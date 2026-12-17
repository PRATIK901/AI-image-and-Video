-- Job system (Prompt 20): start / finish a provider job safely, and live job status.
--
-- start_job:  the provider accepted the job → save its request id, status "running".
-- finish_job: the job ended → status, output, cost and the credits (commit on success,
--             refund on failure) change together in ONE transaction, exactly once. A second
--             call (same webhook twice, webhook + cron at the same time) changes nothing.
-- Both are called only by trusted server code with the service role (src/server/jobs.ts).

-- ---------- start_job ----------
-- Never moves a job backwards: if the webhook already finished it, only the request id is kept.

create function public.start_job(p_job_id uuid, p_provider_request_id text)
returns table (status public.job_status)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  return query
    update public.jobs j
      set provider_request_id = coalesce(j.provider_request_id, p_provider_request_id),
          status = case when j.status = 'queued' then 'running'::public.job_status else j.status end,
          started_at = coalesce(j.started_at, now())
      where j.id = p_job_id
      returning j.status;
  if not found then
    raise exception 'JOB_NOT_FOUND' using detail = 'This job does not exist.';
  end if;
end;
$$;

-- ---------- finish_job ----------
-- p_succeeded = true  → status "succeeded", output saved, reserved credits committed (spent)
-- p_succeeded = false → status "failed", error saved, reserved credits refunded
-- Returns changed = false when the job had already finished (nothing was done).

create function public.finish_job(
  p_job_id uuid,
  p_succeeded boolean,
  p_output jsonb default null,
  p_error text default null,
  p_cost_usd numeric default null
)
returns table (status public.job_status, changed boolean, credits integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_workspace_id uuid;
  v_job public.jobs;
  v_status public.job_status;
  v_error text;
begin
  if p_succeeded is null then
    raise exception 'INVALID_RESULT' using detail = 'Say whether the job succeeded.';
  end if;

  -- Same lock order as the credit functions (workspace first, then the job): no deadlocks.
  select workspace_id into v_workspace_id from public.jobs where id = p_job_id;
  if not found then
    raise exception 'JOB_NOT_FOUND' using detail = 'This job does not exist.';
  end if;
  perform 1 from public.workspaces where id = v_workspace_id for no key update;
  select * into v_job from public.jobs where id = p_job_id for update;

  if v_job.status in ('succeeded', 'failed') then
    return query select v_job.status, false, v_job.credits_reserved;
    return;
  end if;

  v_status := case when p_succeeded then 'succeeded' else 'failed' end;
  v_error := case when p_succeeded then null else coalesce(nullif(trim(p_error), ''), 'Job failed') end;

  update public.jobs
    set status = v_status,
        output = coalesce(p_output, output),
        error = v_error,
        cost_usd = coalesce(p_cost_usd, cost_usd),
        started_at = coalesce(started_at, now()),
        finished_at = now()
    where id = p_job_id;

  if exists (select 1 from public.credit_ledger where job_id = p_job_id and type = 'reserve') then
    if p_succeeded then
      perform public.commit_credits(p_job_id);
    else
      perform public.refund_credits(p_job_id, v_error);
    end if;
  end if;

  return query select v_status, true, v_job.credits_reserved;
end;
$$;

revoke all on function public.start_job(uuid, text) from public, anon, authenticated;
revoke all on function public.finish_job(uuid, boolean, jsonb, text, numeric)
  from public, anon, authenticated;
grant execute on function public.start_job(uuid, text) to service_role;
grant execute on function public.finish_job(uuid, boolean, jsonb, text, numeric) to service_role;

-- ---------- live job status in the browser (useJobStatus) ----------
-- Members already read their jobs (policy "jobs: members read"); our cost column stays hidden
-- by the column grants.
alter publication supabase_realtime add table public.jobs;
