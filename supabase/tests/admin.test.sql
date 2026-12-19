-- Tests for the admin panel (supabase/migrations/20261219190000_admin.sql): suspended people,
-- our cost per job (estimate → cost_usd), admin_refund_job and the overview numbers.
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK, so no test data is
-- left behind. The first failing check stops the script with "TEST FAILED: <what>".
-- On success the last result is: all_admin_tests_passed = <number of checks>.
-- The overview numbers are compared before / after the test data (the project has real rows).

begin;

-- ---------- tiny test helpers (temporary, gone after the transaction) ----------

create temporary table test_count (n integer not null);
insert into test_count values (0);
grant select, update on test_count to public;

create function pg_temp.check(ok boolean, what text) returns void
language plpgsql as $$
begin
  if ok is not true then
    raise exception 'TEST FAILED: %', what;
  end if;
  update test_count set n = n + 1;
end;
$$;

create function pg_temp.check_error(sql text, code text, what text) returns void
language plpgsql as $$
begin
  execute sql;
  raise exception 'TEST FAILED: % (expected error %, but it worked)', what, code;
exception
  when others then
    if sqlerrm like 'TEST FAILED:%' then
      raise;
    end if;
    perform pg_temp.check(sqlerrm like code, format('%s → expected %s, got "%s"', what, code, sqlerrm));
end;
$$;

-- the overview numbers before any test data
create temporary table before_day as
  select * from public.admin_daily_stats((now() at time zone 'Asia/Kolkata')::date,
                                         (now() at time zone 'Asia/Kolkata')::date);
create temporary table before_totals as select * from public.admin_totals(now(), 15);
create temporary table before_models as select * from public.admin_model_stats(now() - interval '1 day');

-- ---------- test data: users d1 (owner) and d2, workspace W, four jobs ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d1', 'admin-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000d2', 'admin-test-2@example.com', '{}');

insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000000c1', 'Admin Test', 'admin-test', '00000000-0000-4000-8000-0000000000d1');
insert into public.credit_ledger (workspace_id, amount, type, note)
  values ('00000000-0000-4000-8000-0000000000c1', 2000, 'grant', 'Test credits');

-- b1 will succeed (no provider price), b2 succeed with a price, b3 fail, b4 stay running
insert into public.jobs (id, workspace_id, kind, model_id, provider, status, cost_estimate_usd, created_at)
select v.id::uuid, '00000000-0000-4000-8000-0000000000c1', 'avatar', m.id, 'fal', 'running',
       v.estimate, v.made
from public.models m,
  (values ('00000000-0000-4000-8000-0000000002b1', 0.4, now()),
          ('00000000-0000-4000-8000-0000000002b2', 0.4, now()),
          ('00000000-0000-4000-8000-0000000002b3', 0.4, now()),
          ('00000000-0000-4000-8000-0000000002b4', 0.4, now() - interval '20 minutes'))
    as v(id, estimate, made)
where m.slug = 'flashtalk';
select public.reserve_credits('00000000-0000-4000-8000-0000000000c1', 200, '00000000-0000-4000-8000-0000000002b1');
select public.reserve_credits('00000000-0000-4000-8000-0000000000c1', 200, '00000000-0000-4000-8000-0000000002b2');
select public.reserve_credits('00000000-0000-4000-8000-0000000000c1', 200, '00000000-0000-4000-8000-0000000002b3');
select public.reserve_credits('00000000-0000-4000-8000-0000000000c1', 200, '00000000-0000-4000-8000-0000000002b4');

-- ---------- 1. what a job costs us ----------

select public.finish_job('00000000-0000-4000-8000-0000000002b1', true, '{}'::jsonb, null, null);
select public.finish_job('00000000-0000-4000-8000-0000000002b2', true, '{}'::jsonb, null, 0.25);
select public.finish_job('00000000-0000-4000-8000-0000000002b3', false, null, 'Provider error', null);

select pg_temp.check(
  (select cost_usd = 0.4 from public.jobs where id = '00000000-0000-4000-8000-0000000002b1'),
  'a job without a provider price costs our estimate');
select pg_temp.check(
  (select cost_usd = 0.25 from public.jobs where id = '00000000-0000-4000-8000-0000000002b2'),
  'the provider''s own price wins');
select pg_temp.check(
  (select cost_usd is null from public.jobs where id = '00000000-0000-4000-8000-0000000002b3'),
  'a failed job costs nothing');

-- ---------- 2. admin_refund_job ----------

select pg_temp.check(
  (select refunded = 200 and balance = 2000 - 200 - 200 - 200 + 200
   from public.admin_refund_job('00000000-0000-4000-8000-0000000002b1',
                                '00000000-0000-4000-8000-0000000000d1', '  Blurry presenter ')),
  'a finished job''s credits come back');
select pg_temp.check(
  (select type = 'grant' and amount = 200 and note = 'Blurry presenter'
          and created_by = '00000000-0000-4000-8000-0000000000d1'
   from public.credit_ledger where job_id = '00000000-0000-4000-8000-0000000002b1' and type = 'grant'),
  'the refund is a credit row that names the job and the admin');
select pg_temp.check(
  exists (select 1 from public.audit_log
          where action = 'admin.job_refunded' and target_id = '00000000-0000-4000-8000-0000000002b1'
            and actor_id = '00000000-0000-4000-8000-0000000000d1'
            and (details ->> 'credits')::integer = 200),
  'the refund is in the audit log with the admin');
select pg_temp.check_error(
  $$select public.admin_refund_job('00000000-0000-4000-8000-0000000002b1', null, 'Again')$$,
  'ALREADY_REFUNDED%', 'a job is refunded only once');
select pg_temp.check_error(
  $$select public.admin_refund_job('00000000-0000-4000-8000-0000000002b3', null, 'Failed')$$,
  'ALREADY_REFUNDED%', 'a failed job was already refunded');
select pg_temp.check_error(
  $$select public.admin_refund_job('00000000-0000-4000-8000-0000000002b4', null, 'Running')$$,
  'NOT_FINISHED%', 'a running job is stopped instead');
select pg_temp.check_error(
  $$select public.admin_refund_job('00000000-0000-4000-8000-0000000002b2', null, '  ')$$,
  'NOTE_REQUIRED%', 'a refund needs a reason');
select pg_temp.check_error(
  $$select public.admin_refund_job('00000000-0000-4000-8000-0000000009b9', null, 'x')$$,
  'JOB_NOT_FOUND%', 'unknown jobs are refused');

-- ---------- 3. suspended people ----------

update public.profiles
  set suspended_at = now(), suspended_reason = 'Spam or abuse of the free trial'
  where id = '00000000-0000-4000-8000-0000000000d2';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d2","role":"authenticated"}', true);
select pg_temp.check_error(
  $$update public.profiles set suspended_at = null where id = '00000000-0000-4000-8000-0000000000d2'$$,
  '%permission denied%', 'nobody can lift their own suspension');
select pg_temp.check_error(
  $$select cost_estimate_usd from public.jobs limit 1$$,
  '%permission denied%', 'users can''t read our cost estimate');
reset role;

-- ---------- 4. the overview numbers ----------

insert into public.payments (workspace_id, provider, provider_payment_id, amount_minor, currency, status, credits, paid_at)
  values ('00000000-0000-4000-8000-0000000000c1', 'manual', 'ADMIN-TEST-1', 499900, 'INR', 'succeeded', 5500, now()),
         ('00000000-0000-4000-8000-0000000000c1', 'manual', 'ADMIN-TEST-2', 2900, 'USD', 'succeeded', 2000, now()),
         ('00000000-0000-4000-8000-0000000000c1', 'manual', 'ADMIN-TEST-3', 100000, 'INR', 'pending', 0, null);
insert into public.ad_projects (id, workspace_id, name, status)
  values ('00000000-0000-4000-8000-0000000002e1', '00000000-0000-4000-8000-0000000000c1', 'Test ad', 'active');
insert into public.ad_variants (id, workspace_id, project_id, kind, status) values
  ('00000000-0000-4000-8000-0000000002f1', '00000000-0000-4000-8000-0000000000c1',
   '00000000-0000-4000-8000-0000000002e1', 'original', 'ready'),
  ('00000000-0000-4000-8000-0000000002f2', '00000000-0000-4000-8000-0000000000c1',
   '00000000-0000-4000-8000-0000000002e1', 'original', 'failed');

create temporary table after_day as
  select * from public.admin_daily_stats((now() at time zone 'Asia/Kolkata')::date,
                                         (now() at time zone 'Asia/Kolkata')::date);

select pg_temp.check(
  (select a.signups - b.signups = 2
          and a.ads_ready - b.ads_ready = 1
          and a.jobs_finished - b.jobs_finished = 3
          and a.jobs_failed - b.jobs_failed = 1
          and a.revenue_inr_minor - b.revenue_inr_minor = 499900
          and a.revenue_usd_minor - b.revenue_usd_minor = 2900
          and a.provider_cost_usd - b.provider_cost_usd = 0.65
   from after_day a, before_day b),
  'today''s numbers: signups, ready ads, finished / failed jobs, paid money, our cost');
select pg_temp.check(
  (select count(*) = 7 and min(day) = (now() at time zone 'Asia/Kolkata')::date - 6
   from public.admin_daily_stats((now() at time zone 'Asia/Kolkata')::date - 6,
                                 (now() at time zone 'Asia/Kolkata')::date)),
  'one row per day, empty days included');

select pg_temp.check(
  (select a.users - b.users = 2
          and a.suspended_users - b.suspended_users = 1
          and a.workspaces - b.workspaces = 1
          and a.active_workspaces_7d - b.active_workspaces_7d = 1
          and a.stuck_jobs - b.stuck_jobs = 1
   from public.admin_totals(now(), 15) a, before_totals b),
  'totals: people, suspended, workspaces, active workspaces, stuck jobs');

select pg_temp.check(
  (select a.finished - coalesce(b.finished, 0) = 3
          and a.failed - coalesce(b.failed, 0) = 1
          and a.cost_usd - coalesce(b.cost_usd, 0) = 0.65
   from public.admin_model_stats(now() - interval '1 day') a
   left join before_models b on b.model_id = a.model_id
   where a.slug = 'flashtalk'),
  'per model: finished, failed and our cost');

-- ---------- 5. only the server may call these ----------

select pg_temp.check(
  not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('admin_refund_job', 'admin_daily_stats', 'admin_totals', 'admin_model_stats')
      and (has_function_privilege('anon', p.oid, 'execute')
           or has_function_privilege('authenticated', p.oid, 'execute'))),
  'users cannot run the admin functions');

select n as all_admin_tests_passed from test_count;

rollback;
