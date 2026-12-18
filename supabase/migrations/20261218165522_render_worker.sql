-- Render worker (Prompt 29): the FFmpeg service in /worker takes render tasks one at a time.
--
--   claim_render_task(worker)        the oldest queued task (or one whose worker stopped sending
--                                    heartbeats) → running, for this worker only. FOR UPDATE SKIP
--                                    LOCKED: two workers never get the same task.
--   heartbeat_render_task(task, w)   "still working" every ~20 s; false = the task isn't yours.
--   finish_render_task(task, w, …)   done (file + poster), or failed: back in the queue with a
--                                    short pause for up to 2 retries (3 attempts), then failed.
--   release_render_task(task, w)     the worker is shutting down: back in the queue, attempt
--                                    not counted.
--
-- Called only by the worker with the service-role key. The ad's status follows its render tasks
-- through the trigger from 20261218161516_ad_generation.sql.

alter table public.render_tasks
  add column heartbeat_at timestamptz,
  add column retry_at timestamptz,
  add column poster_key text,
  add column duration_seconds numeric(6, 2) check (duration_seconds is null or duration_seconds > 0);

-- the worker's queue, oldest first: now also running tasks (to take over a vanished worker's)
drop index public.render_tasks_queue_idx;
create index render_tasks_queue_idx on public.render_tasks (created_at)
  where status in ('queued', 'running');

-- ---------- claim ----------

create function public.claim_render_task(
  p_worker_id text,
  p_stale_after interval default interval '2 minutes',
  p_max_attempts integer default 3
)
returns setof public.render_tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if coalesce(trim(p_worker_id), '') = '' then
    raise exception 'WORKER_ID_REQUIRED';
  end if;

  -- a worker vanished on its last attempt: give up on that task
  update public.render_tasks
    set status = 'failed',
        error = 'The video worker stopped responding.',
        finished_at = now(),
        heartbeat_at = null
    where status = 'running'
      and heartbeat_at < now() - p_stale_after
      and attempts >= p_max_attempts;

  select id into v_id
    from public.render_tasks
    where (status = 'queued' and (retry_at is null or retry_at <= now()))
       or (status = 'running' and heartbeat_at < now() - p_stale_after)
    order by created_at
    limit 1
    for update skip locked;
  if v_id is null then
    return;
  end if;

  return query
    update public.render_tasks
      set status = 'running',
          worker_id = p_worker_id,
          attempts = attempts + 1,
          started_at = now(),
          heartbeat_at = now(),
          retry_at = null,
          finished_at = null
      where id = v_id
      returning *;
end;
$$;

-- ---------- heartbeat ----------

create function public.heartbeat_render_task(p_task_id uuid, p_worker_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.render_tasks
    set heartbeat_at = now()
    where id = p_task_id and worker_id = p_worker_id and status = 'running';
  return found;
end;
$$;

-- ---------- finish ----------

create function public.finish_render_task(
  p_task_id uuid,
  p_worker_id text,
  p_ok boolean,
  p_output_key text default null,
  p_poster_key text default null,
  p_duration_seconds numeric default null,
  p_error text default null,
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
          duration_seconds = p_duration_seconds, error = null, finished_at = now(),
          heartbeat_at = null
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

-- ---------- release (worker shutting down) ----------

create function public.release_render_task(p_task_id uuid, p_worker_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.render_tasks
    set status = 'queued', worker_id = null, heartbeat_at = null,
        attempts = greatest(attempts - 1, 0)
    where id = p_task_id and worker_id = p_worker_id and status = 'running';
  return found;
end;
$$;

-- only the worker (service role) may call these
revoke all on function public.claim_render_task(text, interval, integer) from public, anon, authenticated;
revoke all on function public.heartbeat_render_task(uuid, text) from public, anon, authenticated;
revoke all on function public.finish_render_task(uuid, text, boolean, text, text, numeric, text, integer)
  from public, anon, authenticated;
revoke all on function public.release_render_task(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_render_task(text, interval, integer) to service_role;
grant execute on function public.heartbeat_render_task(uuid, text) to service_role;
grant execute on function public.finish_render_task(uuid, text, boolean, text, text, numeric, text, integer)
  to service_role;
grant execute on function public.release_render_task(uuid, text) to service_role;
