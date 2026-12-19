-- Translations (Prompt 33): "Translate this ad" makes a new version of a finished ad in another
-- language, linked to the version it came from (ad_variants.kind = 'translation',
-- parent_variant_id = that version). Its presenter clips are re-voiced with Kling LipSync, which
-- only takes 2–10 s clips, so the render worker first cuts the original clips and the new
-- voice-overs into matching pieces:
--
--   render_tasks.kind   'render'        one ad in one format (as before)
--                       'lipsync_prep'  cut the clips + voice-overs into pieces for lip-sync
--                                       (one per translation; output_key = its list of pieces)
--
-- The ad's status follows only its 'render' tasks (trigger below); a caption edit re-renders
-- only those. One translation per version and language.

alter table public.render_tasks
  add column kind text not null default 'render' check (kind in ('render', 'lipsync_prep'));

drop index public.render_tasks_variant_format_key;
create unique index render_tasks_variant_kind_format_key
  on public.render_tasks (ad_variant_id, kind, format);

-- a translation always says which version it translates, once per language
alter table public.ad_variants
  add constraint ad_variants_translation_parent_check
    check (kind <> 'translation' or parent_variant_id is not null);
create unique index ad_variants_translation_language_key
  on public.ad_variants (parent_variant_id, language) where kind = 'translation';

-- ---------- the ad's status follows its render tasks only ----------

create or replace function public.sync_variant_render_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_done integer;
  v_failed integer;
  v_outputs jsonb;
begin
  -- lip-sync prep tasks are followed by the orchestrator (advanceAd), not here
  if new.kind <> 'render' then
    return null;
  end if;

  select count(*),
         count(*) filter (where status = 'succeeded'),
         count(*) filter (where status = 'failed'),
         coalesce(jsonb_object_agg(format::text, output_key) filter (where status = 'succeeded'), '{}'::jsonb)
    into v_total, v_done, v_failed, v_outputs
    from public.render_tasks
    where ad_variant_id = new.ad_variant_id and kind = 'render';

  if v_failed > 0 then
    update public.ad_variants
      set status = 'failed', error = 'Putting the video together failed.'
      where id = new.ad_variant_id;
  elsif v_done = v_total then
    update public.ad_variants
      set status = 'ready', outputs = v_outputs, error = null
      where id = new.ad_variant_id;
  else
    update public.ad_variants
      set status = 'rendering', error = null
      where id = new.ad_variant_id and status <> 'rendering';
  end if;
  return null;
end;
$$;

revoke all on function public.sync_variant_render_status() from public, anon, authenticated;

-- ---------- caption edits re-render the videos, never the lip-sync prep ----------

create or replace function public.rerender_ad_captions(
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
    where ad_variant_id = p_variant_id and kind = 'render' and status = 'succeeded';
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

revoke all on function public.rerender_ad_captions(uuid, jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.rerender_ad_captions(uuid, jsonb, integer) to service_role;
