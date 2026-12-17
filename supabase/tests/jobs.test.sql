-- Tests for start_job / finish_job (supabase/migrations/20261217170000_job_system.sql).
--
-- Run:  npm run db:test   (with the other SQL tests; on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_job_tests_passed = <number of checks>.

begin;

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
    perform pg_temp.check(sqlerrm like '%' || code || '%', format('%s → expected %s, got "%s"', what, code, sqlerrm));
end;
$$;

-- ---------- test data: a workspace with 1,000 credits and 4 jobs ----------
--   21 = succeeds, 22 = fails, 23 = no credits reserved, 24 = webhook arrives before start_job

insert into auth.users (id, email, raw_user_meta_data)
  values ('00000000-0000-4000-8000-0000000000d1', 'jobs-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000000e1', 'Job Test', 'job-test', '00000000-0000-4000-8000-0000000000d1');
insert into public.credit_ledger (workspace_id, amount, type, note)
  values ('00000000-0000-4000-8000-0000000000e1', 1000, 'grant', 'Test credits');

insert into public.jobs (id, workspace_id, kind, model_id, provider)
select v.id::uuid, '00000000-0000-4000-8000-0000000000e1', 'avatar', m.id, 'fal'
from (values ('00000000-0000-4000-8000-000000000021'), ('00000000-0000-4000-8000-000000000022'),
             ('00000000-0000-4000-8000-000000000023'), ('00000000-0000-4000-8000-000000000024')) as v (id)
join public.models m on m.slug = 'flashtalk';

select public.reserve_credits('00000000-0000-4000-8000-0000000000e1', 200, '00000000-0000-4000-8000-000000000021');
select public.reserve_credits('00000000-0000-4000-8000-0000000000e1', 200, '00000000-0000-4000-8000-000000000022');
select public.reserve_credits('00000000-0000-4000-8000-0000000000e1', 200, '00000000-0000-4000-8000-000000000024');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000e1') = 400, 'setup: 3 × 200 credits reserved');

-- ---------- start_job ----------

select pg_temp.check(
  (select status = 'running' from public.start_job('00000000-0000-4000-8000-000000000021', 'req-21')),
  'start_job: queued → running');
select pg_temp.check(
  (select provider_request_id = 'req-21' and started_at is not null from public.jobs where id = '00000000-0000-4000-8000-000000000021'),
  'start_job saves the request id and start time');
select pg_temp.check_error($$select public.start_job('00000000-0000-4000-8000-0000000000ff', 'x')$$,
  'JOB_NOT_FOUND', 'start_job of an unknown job');

-- ---------- success: commit exactly once ----------

select pg_temp.check(
  (select status = 'succeeded' and changed and credits = 200
     from public.finish_job('00000000-0000-4000-8000-000000000021', true, '{"files": [{"key": "a.png"}]}', null, 0.003)),
  'finish_job success: succeeded, changed');
select pg_temp.check(
  (select output -> 'files' -> 0 ->> 'key' = 'a.png' and cost_usd = 0.003 and finished_at is not null and error is null
     from public.jobs where id = '00000000-0000-4000-8000-000000000021'),
  'success saves output, cost and finish time');
select pg_temp.check(
  (select count(*) = 1 from public.credit_ledger where job_id = '00000000-0000-4000-8000-000000000021' and type = 'commit'),
  'success commits the credits');
select pg_temp.check(
  (select not changed and status = 'succeeded'
     from public.finish_job('00000000-0000-4000-8000-000000000021', true, '{"files": []}')),
  'same webhook twice: nothing changes');
select pg_temp.check(
  (select not changed and status = 'succeeded'
     from public.finish_job('00000000-0000-4000-8000-000000000021', false, null, 'late failure')),
  'a late failure after success: nothing changes (no refund)');
select pg_temp.check(
  (select count(*) = 2 from public.credit_ledger where job_id = '00000000-0000-4000-8000-000000000021'),
  'still exactly reserve + commit for the succeeded job');
select pg_temp.check(
  (select output -> 'files' -> 0 ->> 'key' = 'a.png' from public.jobs where id = '00000000-0000-4000-8000-000000000021'),
  'the first output is kept');

-- ---------- failure: refund exactly once ----------

select pg_temp.check(
  (select status = 'failed' and changed
     from public.finish_job('00000000-0000-4000-8000-000000000022', false, null, 'Out of memory')),
  'finish_job failure: failed, changed');
select pg_temp.check(
  (select error = 'Out of memory' from public.jobs where id = '00000000-0000-4000-8000-000000000022'),
  'failure saves the error');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000e1') = 600,
  'failure refunds 200 credits (400 → 600)');
select public.finish_job('00000000-0000-4000-8000-000000000022', false, null, 'Out of memory');
select public.finish_job('00000000-0000-4000-8000-000000000022', true, '{}');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000e1') = 600,
  'failure twice, then a late success: still refunded only once');
select pg_temp.check(
  (select status = 'failed' from public.jobs where id = '00000000-0000-4000-8000-000000000022'),
  'a failed job stays failed');

-- ---------- a job without reserved credits ----------

select pg_temp.check(
  (select status = 'succeeded' and changed and credits = 0
     from public.finish_job('00000000-0000-4000-8000-000000000023', true, '{}')),
  'a job with no credits reserved finishes without touching credits');
select pg_temp.check(
  (select count(*) = 0 from public.credit_ledger where job_id = '00000000-0000-4000-8000-000000000023'),
  'no ledger rows for it');
select public.finish_job('00000000-0000-4000-8000-000000000024', false, null, '  ');
select pg_temp.check(
  (select status = 'failed' and error = 'Job failed' from public.jobs where id = '00000000-0000-4000-8000-000000000024'),
  'an empty error becomes "Job failed"');

-- ---------- the webhook can arrive before start_job ----------

select pg_temp.check(
  (select status = 'failed' from public.start_job('00000000-0000-4000-8000-000000000024', 'req-24')),
  'start_job after the job finished: status stays failed');
select pg_temp.check(
  (select provider_request_id = 'req-24' from public.jobs where id = '00000000-0000-4000-8000-000000000024'),
  '… but the request id is still saved');

select pg_temp.check_error($$select public.finish_job('00000000-0000-4000-8000-0000000000ff', true)$$,
  'JOB_NOT_FOUND', 'finish_job of an unknown job');

-- ---------- only the service role may call them ----------

set local role authenticated;
select pg_temp.check_error($$select public.finish_job('00000000-0000-4000-8000-000000000021', true)$$,
  'permission denied', 'signed-in users can''t finish jobs');
select pg_temp.check_error($$select public.start_job('00000000-0000-4000-8000-000000000021', 'x')$$,
  'permission denied', 'signed-in users can''t start jobs');
reset role;

select pg_temp.check(
  (select count(*) = 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'jobs'),
  'jobs are in the realtime publication');

select n as all_job_tests_passed from test_count;

rollback;
