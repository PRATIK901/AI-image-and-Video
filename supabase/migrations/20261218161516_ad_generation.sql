-- Ad generation (Prompt 28): the orchestrator (src/server/orchestrator.ts) turns an ad project
-- into jobs (one per step: voices, presenter clips, B-roll) and render tasks (one per ad and
-- format) for the worker.
--
-- jobs.step           which step of the project a job does, e.g. "body:voice",
--                     "hook:<variant id>:avatar", "broll:1". At most one live (not failed) job
--                     per step, so two webhooks arriving together can never start a step twice.
-- jobs.waiting        prepared (credits held) but not sent yet: waits for an earlier step
--                     (a presenter clip waits for its voice-over). The cron leaves these alone.
-- render_tasks        one per ad and format; a trigger keeps the ad's status in step
--                     (rendering → ready, or failed = "needs retry").

-- ---------- jobs: project + step ----------

alter table public.jobs
  add column ad_project_id uuid,
  add column step text check (step is null or char_length(step) between 1 and 80),
  add column waiting boolean not null default false,
  add constraint jobs_ad_project_fk foreign key (ad_project_id, workspace_id)
    references public.ad_projects (id, workspace_id) on delete set null (ad_project_id);

create unique index jobs_live_step_idx on public.jobs (ad_project_id, step)
  where ad_project_id is not null and step is not null and status <> 'failed';
create index jobs_ad_project_id_idx on public.jobs (ad_project_id);

-- members read the new columns too (live timeline); our cost column stays hidden
grant select (ad_project_id, step, waiting) on public.jobs to authenticated;

-- ---------- render_tasks: project + one per ad and format ----------

alter table public.render_tasks
  add column ad_project_id uuid,
  add constraint render_tasks_ad_project_fk foreign key (ad_project_id, workspace_id)
    references public.ad_projects (id, workspace_id) on delete cascade;

create unique index render_tasks_variant_format_key on public.render_tasks (ad_variant_id, format);
create index render_tasks_ad_project_id_idx on public.render_tasks (ad_project_id);

-- ---------- keep an ad's status in step with its render tasks ----------
-- all succeeded → "ready" with outputs {"9:16": "<key>", …}; any failed → "failed" (the app
-- shows "Needs retry"); otherwise → "rendering". The worker only updates its own task.

create function public.sync_variant_render_status()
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
  select count(*),
         count(*) filter (where status = 'succeeded'),
         count(*) filter (where status = 'failed'),
         coalesce(jsonb_object_agg(format::text, output_key) filter (where status = 'succeeded'), '{}'::jsonb)
    into v_total, v_done, v_failed, v_outputs
    from public.render_tasks
    where ad_variant_id = new.ad_variant_id;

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

create trigger render_tasks_sync_variant
  after insert or update of status on public.render_tasks
  for each row execute function public.sync_variant_render_status();
