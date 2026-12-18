-- Tests for the render worker functions (supabase/migrations/20261218165522_render_worker.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_render_worker_tests_passed = <number of checks>.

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

create function pg_temp.check_error(sql text, expected text, what text) returns void
language plpgsql as $$
begin
  execute sql;
  raise exception 'TEST FAILED: % (expected an error, but it worked)', what;
exception
  when others then
    if sqlerrm like 'TEST FAILED:%' then
      raise;
    end if;
    perform pg_temp.check(position(expected in sqlerrm) > 0, format('%s → got "%s"', what, sqlerrm));
end;
$$;

-- The queue is shared with real tasks: park them for this test (rolled back at the end).
update public.render_tasks set status = 'succeeded', output_key = coalesce(output_key, 'x')
  where status in ('queued', 'running');

-- ---------- test data: one ad with 2 render tasks ----------

insert into auth.users (id, email, raw_user_meta_data)
  values ('00000000-0000-4000-8000-0000000000c9', 'render-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000000a9', 'Render Test', 'render-test', '00000000-0000-4000-8000-0000000000c9');
insert into public.ad_projects (id, workspace_id, name, status)
  values ('00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-0000000000a9', 'Render ad', 'active');
insert into public.ad_variants (id, workspace_id, project_id, kind, status)
  values ('00000000-0000-4000-8000-000000000291', '00000000-0000-4000-8000-0000000000a9',
          '00000000-0000-4000-8000-000000000281', 'original', 'generating');
insert into public.render_tasks (id, workspace_id, ad_project_id, ad_variant_id, format, created_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-0000000000a9',
   '00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-000000000291', '9:16', now() - interval '2 minutes'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-0000000000a9',
   '00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-000000000291', '1:1', now() - interval '1 minute');

-- ---------- 1. claim: oldest first, never twice ----------

select pg_temp.check(
  (select id = '00000000-0000-4000-8000-000000000301' and status = 'running' and worker_id = 'w1' and attempts = 1
      and heartbeat_at is not null
     from public.claim_render_task('w1')),
  'w1 claims the oldest task');
select pg_temp.check(
  (select id = '00000000-0000-4000-8000-000000000302' from public.claim_render_task('w2')),
  'w2 gets the next one, not the same');
select pg_temp.check((select count(*) = 0 from public.claim_render_task('w3')), 'nothing left for w3');
select pg_temp.check_error($$select * from public.claim_render_task('  ')$$, 'WORKER_ID_REQUIRED', 'a worker needs an id');

-- ---------- 2. heartbeat: only the holder ----------

select pg_temp.check(public.heartbeat_render_task('00000000-0000-4000-8000-000000000301', 'w1'), 'w1 heartbeat ok');
select pg_temp.check(not public.heartbeat_render_task('00000000-0000-4000-8000-000000000301', 'w2'), 'w2 can''t heartbeat w1''s task');

-- ---------- 3. failure → retry with a pause, then failed ----------

select pg_temp.check(
  (select status = 'queued' and will_retry and changed
     from public.finish_render_task('00000000-0000-4000-8000-000000000301', 'w1', false, p_error => 'ffmpeg exited 1')),
  '1st failure → back in the queue');
select pg_temp.check(
  (select retry_at > now() and worker_id is null and error = 'ffmpeg exited 1'
     from public.render_tasks where id = '00000000-0000-4000-8000-000000000301'),
  'it waits before the retry');
select pg_temp.check((select count(*) = 0 from public.claim_render_task('w3')), 'not claimable during the pause');

update public.render_tasks set retry_at = now() - interval '1 second' where id = '00000000-0000-4000-8000-000000000301';
select pg_temp.check((select attempts = 2 from public.claim_render_task('w3')), 'retry: attempt 2');
select public.finish_render_task('00000000-0000-4000-8000-000000000301', 'w3', false, p_error => 'boom');
update public.render_tasks set retry_at = null where id = '00000000-0000-4000-8000-000000000301';
select pg_temp.check((select attempts = 3 from public.claim_render_task('w3')), 'retry: attempt 3');
select pg_temp.check(
  (select status = 'failed' and not will_retry
     from public.finish_render_task('00000000-0000-4000-8000-000000000301', 'w3', false, p_error => 'boom')),
  '3rd failure → failed for good');
select pg_temp.check(
  (select status = 'failed' from public.ad_variants where id = '00000000-0000-4000-8000-000000000291'),
  'the ad shows "needs retry"');

-- ---------- 4. success + a slow worker can't overwrite ----------

select pg_temp.check(
  (select status = 'succeeded' and changed from public.finish_render_task(
     '00000000-0000-4000-8000-000000000302', 'w2', true, 'r/11.mp4', 'r/11.jpg', 21.5)),
  'success saves the file');
select pg_temp.check(
  (select output_key = 'r/11.mp4' and poster_key = 'r/11.jpg' and duration_seconds = 21.5 and finished_at is not null
     from public.render_tasks where id = '00000000-0000-4000-8000-000000000302'),
  'file, poster and length saved');
select pg_temp.check(
  (select not changed from public.finish_render_task('00000000-0000-4000-8000-000000000302', 'w2', false, p_error => 'late')),
  'a second finish changes nothing');
select pg_temp.check_error($$select * from public.finish_render_task('00000000-0000-4000-8000-0000000003ff', 'w1', true, 'x')$$,
  'TASK_NOT_FOUND', 'unknown task');

-- ---------- 5. a vanished worker: taken over, then given up ----------

update public.render_tasks set status = 'queued', attempts = 0, retry_at = null, error = null
  where id = '00000000-0000-4000-8000-000000000301';
select public.claim_render_task('w1');
update public.render_tasks set heartbeat_at = now() - interval '5 minutes' where id = '00000000-0000-4000-8000-000000000301';
select pg_temp.check(
  (select worker_id = 'w4' and attempts = 2 from public.claim_render_task('w4')),
  'a task without heartbeats is taken over');
select pg_temp.check(
  (select not changed from public.finish_render_task('00000000-0000-4000-8000-000000000301', 'w1', true, 'old.mp4')),
  'the old worker can''t finish it any more');

select pg_temp.check(public.release_render_task('00000000-0000-4000-8000-000000000301', 'w4'), 'release on shutdown');
select pg_temp.check(
  (select status = 'queued' and attempts = 1 and worker_id is null from public.render_tasks
    where id = '00000000-0000-4000-8000-000000000301'),
  'released: queued again, attempt not counted');

update public.render_tasks set status = 'running', attempts = 3, worker_id = 'w4', heartbeat_at = now() - interval '5 minutes'
  where id = '00000000-0000-4000-8000-000000000301';
select pg_temp.check((select count(*) = 0 from public.claim_render_task('w5')), 'out of attempts: not taken over');
select pg_temp.check(
  (select status = 'failed' and error like '%stopped responding%' from public.render_tasks
    where id = '00000000-0000-4000-8000-000000000301'),
  'out of attempts: failed');

-- ---------- 6. only the service role ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c9","role":"authenticated"}', true);
select pg_temp.check_error($$select * from public.claim_render_task('evil')$$, 'permission denied', 'users can''t claim tasks');
reset role;

select n as all_render_worker_tests_passed from test_count;

rollback;
