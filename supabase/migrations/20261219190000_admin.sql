-- Admin panel (/admin): suspended people, our real cost per job, refunds of finished jobs by
-- an admin, and the numbers of the overview page. Everything here is server only (service role).

-- ---------- suspended people ----------
-- Set only by the admin panel (users can't update these columns: profiles has column grants).

alter table public.profiles
  add column suspended_at timestamptz,
  add column suspended_reason text
    check (suspended_reason is null or char_length(suspended_reason) between 1 and 500);

create index profiles_suspended_idx on public.profiles (suspended_at) where suspended_at is not null;

-- ---------- what a job costs us ----------
-- fal never tells us its price in the result, so every job stores our estimate when it is
-- made (the model's price × how much it uses). When a job succeeds without a price from the
-- provider, cost_usd becomes that estimate. Users can't read either column (jobs has column
-- grants).

alter table public.jobs
  add column cost_estimate_usd numeric(12, 6) check (cost_estimate_usd >= 0);

create function public.fill_job_cost()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'succeeded' and new.cost_usd is null then
    new.cost_usd := new.cost_estimate_usd;
  end if;
  return new;
end;
$$;

create trigger jobs_fill_cost
  before update of status, cost_usd on public.jobs
  for each row execute function public.fill_job_cost();

create index jobs_finished_at_idx on public.jobs (finished_at) where finished_at is not null;

-- ---------- admin_refund_job: give back the credits of a finished job ----------
-- For a job that succeeded but whose result was bad. A failed job was already refunded by
-- finish_job; a running one is stopped instead (that refunds it). At most once per job.

create unique index credit_ledger_job_grant_idx on public.credit_ledger (job_id)
  where type = 'grant' and job_id is not null;

create function public.admin_refund_job(p_job_id uuid, p_actor_id uuid, p_note text)
returns table (ledger_id uuid, refunded integer, balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_job public.jobs;
  v_reserve public.credit_ledger;
  v_id uuid;
begin
  if nullif(trim(p_note), '') is null then
    raise exception 'NOTE_REQUIRED' using detail = 'Say why the credits are given back.';
  end if;
  select * into v_job from public.jobs where id = p_job_id;
  if not found then
    raise exception 'JOB_NOT_FOUND' using detail = 'This job does not exist.';
  end if;
  perform 1 from public.workspaces where id = v_job.workspace_id for no key update;

  select * into v_reserve from public.credit_ledger where job_id = p_job_id and type = 'reserve';
  if not found then
    raise exception 'NOTHING_TO_REFUND' using detail = 'This job held no credits.';
  end if;
  if exists (select 1 from public.credit_ledger
             where job_id = p_job_id and type in ('refund', 'grant')) then
    raise exception 'ALREADY_REFUNDED' using detail = 'This job''s credits were already given back.';
  end if;
  if not exists (select 1 from public.credit_ledger where job_id = p_job_id and type = 'commit') then
    raise exception 'NOT_FINISHED'
      using detail = 'This job is still running: stop it instead (that gives the credits back).';
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, job_id, note, created_by)
    values (v_job.workspace_id, -v_reserve.amount, 'grant', p_job_id, trim(p_note), p_actor_id)
    returning id into v_id;

  insert into public.audit_log (workspace_id, actor_id, action, target_table, target_id, details)
    values (v_job.workspace_id, p_actor_id, 'admin.job_refunded', 'jobs', p_job_id::text,
            jsonb_build_object('credits', -v_reserve.amount, 'note', trim(p_note),
                               'ledger_id', v_id));

  return query select v_id, -v_reserve.amount, public.get_balance(v_job.workspace_id);
end;
$$;

-- ---------- numbers for the overview ----------
-- Days are India days (Asia/Kolkata).

create function public.admin_daily_stats(p_from date, p_to date)
returns table (
  day date,
  signups integer,
  ads_ready integer,
  jobs_finished integer,
  jobs_failed integer,
  revenue_inr_minor bigint,
  revenue_usd_minor bigint,
  provider_cost_usd numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  with days as (
    select d::date as day from generate_series(p_from, p_to, interval '1 day') as d
  ),
  span as (
    select (p_from::timestamp at time zone 'Asia/Kolkata') as start_at,
           ((p_to + 1)::timestamp at time zone 'Asia/Kolkata') as end_at
  ),
  people as (
    select (p.created_at at time zone 'Asia/Kolkata')::date as day, count(*)::integer as n
    from public.profiles p, span
    where p.created_at >= span.start_at and p.created_at < span.end_at
    group by 1
  ),
  ads as (
    select (v.created_at at time zone 'Asia/Kolkata')::date as day, count(*)::integer as n
    from public.ad_variants v, span
    where v.status = 'ready' and v.created_at >= span.start_at and v.created_at < span.end_at
    group by 1
  ),
  work as (
    select (j.finished_at at time zone 'Asia/Kolkata')::date as day,
           count(*)::integer as finished,
           (count(*) filter (where j.status = 'failed'))::integer as failed,
           coalesce(sum(j.cost_usd), 0) as cost
    from public.jobs j, span
    where j.status in ('succeeded', 'failed')
      and j.finished_at >= span.start_at and j.finished_at < span.end_at
    group by 1
  ),
  money as (
    select (p.paid_at at time zone 'Asia/Kolkata')::date as day,
           coalesce(sum(p.amount_minor) filter (where p.currency = 'INR'), 0)::bigint as inr,
           coalesce(sum(p.amount_minor) filter (where p.currency = 'USD'), 0)::bigint as usd
    from public.payments p, span
    where p.status = 'succeeded' and p.paid_at >= span.start_at and p.paid_at < span.end_at
    group by 1
  )
  select days.day,
         coalesce(people.n, 0),
         coalesce(ads.n, 0),
         coalesce(work.finished, 0),
         coalesce(work.failed, 0),
         coalesce(money.inr, 0),
         coalesce(money.usd, 0),
         coalesce(work.cost, 0)
  from days
  left join people on people.day = days.day
  left join ads on ads.day = days.day
  left join work on work.day = days.day
  left join money on money.day = days.day
  order by days.day;
$$;

create function public.admin_totals(p_now timestamptz, p_stuck_minutes integer default 15)
returns table (
  users integer,
  suspended_users integer,
  workspaces integer,
  active_workspaces_7d integer,
  active_workspaces_30d integer,
  paying_workspaces integer,
  open_reports integer,
  stuck_jobs integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.profiles)::integer,
    (select count(*) from public.profiles where suspended_at is not null)::integer,
    (select count(*) from public.workspaces)::integer,
    (select count(distinct workspace_id) from public.jobs
      where created_at >= p_now - interval '7 days')::integer,
    (select count(distinct workspace_id) from public.jobs
      where created_at >= p_now - interval '30 days')::integer,
    (select count(distinct workspace_id) from public.subscriptions
      where status in ('active', 'past_due'))::integer,
    (select count(*) from public.reports where status in ('open', 'reviewing'))::integer,
    (select count(*) from public.jobs
      where status in ('queued', 'running') and not waiting
        and created_at < p_now - make_interval(mins => p_stuck_minutes))::integer;
$$;

create function public.admin_model_stats(p_since timestamptz)
returns table (
  model_id uuid,
  slug text,
  name text,
  type public.model_type,
  finished integer,
  failed integer,
  cost_usd numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.slug, m.name, m.type,
         count(*)::integer,
         (count(*) filter (where j.status = 'failed'))::integer,
         coalesce(sum(j.cost_usd), 0)
  from public.jobs j
  join public.models m on m.id = j.model_id
  where j.status in ('succeeded', 'failed') and j.finished_at >= p_since
  group by m.id, m.slug, m.name, m.type
  order by count(*) filter (where j.status = 'failed') desc, count(*) desc;
$$;

-- the audit log pages: newest first, by kind of action
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_action_idx on public.audit_log (action text_pattern_ops, created_at desc);

-- ---------- only the server may call these ----------

revoke execute on function
  public.fill_job_cost(),
  public.admin_refund_job(uuid, uuid, text),
  public.admin_daily_stats(date, date),
  public.admin_totals(timestamptz, integer),
  public.admin_model_stats(timestamptz)
from public, anon, authenticated;

grant execute on function
  public.admin_refund_job(uuid, uuid, text),
  public.admin_daily_stats(date, date),
  public.admin_totals(timestamptz, integer),
  public.admin_model_stats(timestamptz)
to service_role;
