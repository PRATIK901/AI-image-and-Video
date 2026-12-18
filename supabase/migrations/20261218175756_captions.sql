-- Prompt 30: captions.
--
--   Word timings: MiniMax voice-overs come without them, so each voice-over gets a short
--   speech-to-text job (job kind 'transcript', model type 'transcription': fal Scribe).
--   The caption lines a render drew are saved (render_tasks.captions → ad_variants.captions by
--   the app's worker callback), so the user can edit them and re-render only the assembly:
--   no AI, no credits, a few times per ad.
--
--   finish_render_task(…, p_captions)            also saves the caption lines of the render
--   rerender_ad_captions(variant, cues, max)     saves edited lines and puts the ad's render
--                                                tasks back in the worker's queue
-- Both: service role only (the worker / trusted server code).

alter type public.model_type add value if not exists 'transcription';
alter type public.job_kind add value if not exists 'transcript';

-- the caption lines the worker drew: [{ text, start, end, words? }] (seconds)
alter table public.render_tasks add column captions jsonb;

alter table public.ad_variants
  -- the caption lines in the ad's current video (the caption editor shows these)
  add column captions jsonb,
  -- re-renders after a caption edit (limited by the app: config/ad-style.ts)
  add column caption_rerenders integer not null default 0 check (caption_rerenders >= 0);

drop function public.finish_render_task(uuid, text, boolean, text, text, numeric, text, integer);

create function public.finish_render_task(
  p_task_id uuid,
  p_worker_id text,
  p_ok boolean,
  p_output_key text default null,
  p_poster_key text default null,
  p_duration_seconds numeric default null,
  p_error text default null,
  p_captions jsonb default null,
  p_max_attempts integer default 3
)
returns table (status public.job_status, will_retry boolean, changed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.render_tasks%rowtype;
begin
  select * into v_task from public.render_tasks where id = p_task_id for update;
  if not found then
    raise exception 'TASK_NOT_FOUND';
  end if;
  -- someone else holds it now (this worker was too slow): change nothing
  if v_task.status <> 'running' or v_task.worker_id is distinct from p_worker_id then
    return query select v_task.status, false, false;
    return;
  end if;

  if p_ok then
    if p_output_key is null then
      raise exception 'OUTPUT_KEY_REQUIRED';
    end if;
    update public.render_tasks
      set status = 'succeeded', output_key = p_output_key, poster_key = p_poster_key,
          duration_seconds = p_duration_seconds, captions = p_captions, error = null,
          finished_at = now(), heartbeat_at = null
      where id = p_task_id;
    return query select 'succeeded'::public.job_status, false, true;
  elsif v_task.attempts < p_max_attempts then
    -- try again soon (30 s after the 1st failure, 60 s after the 2nd), maybe on another worker
    update public.render_tasks
      set status = 'queued', worker_id = null, heartbeat_at = null,
          error = left(p_error, 1000),
          retry_at = now() + v_task.attempts * interval '30 seconds'
      where id = p_task_id;
    return query select 'queued'::public.job_status, true, true;
  else
    update public.render_tasks
      set status = 'failed', error = left(p_error, 1000), finished_at = now(), heartbeat_at = null
      where id = p_task_id;
    return query select 'failed'::public.job_status, false, true;
  end if;
end;
$$;

-- Edited caption lines → every format of the ad is put together again with them. Only for a
-- ready ad (nothing rendering), at most p_max_rerenders times. Returns the tasks queued.
create function public.rerender_ad_captions(
  p_variant_id uuid,
  p_cues jsonb,
  p_max_rerenders integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_variant public.ad_variants%rowtype;
  v_queued integer;
begin
  if p_cues is null or jsonb_typeof(p_cues) <> 'array' or jsonb_array_length(p_cues) > 300 then
    raise exception 'CUES_INVALID';
  end if;
  select * into v_variant from public.ad_variants where id = p_variant_id for update;
  if not found then
    raise exception 'VARIANT_NOT_FOUND';
  end if;
  if v_variant.status <> 'ready' then
    raise exception 'NOT_READY';
  end if;
  if v_variant.caption_rerenders >= p_max_rerenders then
    raise exception 'RERENDER_LIMIT';
  end if;

  -- the old video stays in `outputs` until the new one is done (the trigger shows "rendering")
  update public.render_tasks
    set input = jsonb_set(input, '{captions,cues}', p_cues, true),
        status = 'queued', error = null, worker_id = null, attempts = 0, retry_at = null,
        heartbeat_at = null, started_at = null, finished_at = null
    where ad_variant_id = p_variant_id and status = 'succeeded';
  get diagnostics v_queued = row_count;
  if v_queued = 0 then
    raise exception 'NOT_READY';
  end if;

  update public.ad_variants
    set captions = p_cues, caption_rerenders = caption_rerenders + 1
    where id = p_variant_id;
  return v_queued;
end;
$$;

revoke all on function public.finish_render_task(uuid, text, boolean, text, text, numeric, text, jsonb, integer)
  from public, anon, authenticated;
revoke all on function public.rerender_ad_captions(uuid, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.finish_render_task(uuid, text, boolean, text, text, numeric, text, jsonb, integer)
  to service_role;
grant execute on function public.rerender_ad_captions(uuid, jsonb, integer) to service_role;
