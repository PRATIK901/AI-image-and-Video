-- Tests for ad generation (supabase/migrations/20261218161516_ad_generation.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_ad_generation_tests_passed = <number of checks>.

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

-- ---------- test data: workspace A (project + 1 ad), workspace B ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000c1', 'gen-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000c2', 'gen-test-2@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a8', 'Gen Test A', 'gen-test-a', '00000000-0000-4000-8000-0000000000c1'),
  ('00000000-0000-4000-8000-0000000000b8', 'Gen Test B', 'gen-test-b', '00000000-0000-4000-8000-0000000000c2');
insert into public.ad_projects (id, workspace_id, name, status) values
  ('00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-0000000000a8', 'Serum ad', 'active');
insert into public.ad_variants (id, workspace_id, project_id, kind, status) values
  ('00000000-0000-4000-8000-000000000191', '00000000-0000-4000-8000-0000000000a8',
   '00000000-0000-4000-8000-000000000181', 'original', 'generating');

-- ---------- 1. one live job per step ----------

insert into public.jobs (id, workspace_id, ad_project_id, step, kind, model_id, provider)
select '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-0000000000a8',
       '00000000-0000-4000-8000-000000000181', 'body:voice', 'voice', id, 'fal'
from public.models where slug = 'minimax-speech-2.8-turbo';
select pg_temp.check(exists (select 1 from public.jobs where id = '00000000-0000-4000-8000-000000000201' and step = 'body:voice'),
  'a job can name its project and step');

select pg_temp.check_error($$insert into public.jobs (workspace_id, ad_project_id, step, kind, model_id, provider)
  select '00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-000000000181', 'body:voice', 'voice', id, 'fal'
  from public.models where slug = 'minimax-speech-2.8-turbo'$$,
  'jobs_live_step_idx', 'a step can''t have two live jobs');

update public.jobs set status = 'failed' where id = '00000000-0000-4000-8000-000000000201';
insert into public.jobs (workspace_id, ad_project_id, step, kind, model_id, provider, waiting)
select '00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-000000000181', 'body:voice', 'voice', id, 'fal', true
from public.models where slug = 'minimax-speech-2.8-turbo';
select pg_temp.check((select count(*) from public.jobs where ad_project_id = '00000000-0000-4000-8000-000000000181' and step = 'body:voice') = 2,
  'after a failure the step can be retried (new job)');

select pg_temp.check_error($$insert into public.jobs (workspace_id, ad_project_id, step, kind, model_id, provider)
  select '00000000-0000-4000-8000-0000000000b8', '00000000-0000-4000-8000-000000000181', 'broll:1', 'broll', id, 'fal'
  from public.models where slug = 'minimax-speech-2.8-turbo'$$,
  'jobs_ad_project_fk', 'a job can''t point to another workspace''s project');

-- ---------- 2. members see the step columns ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}', true);
select pg_temp.check((select count(*) from public.jobs
  where ad_project_id = '00000000-0000-4000-8000-000000000181' and step = 'body:voice' and waiting) = 1,
  'members read step, project and waiting');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c2","role":"authenticated"}', true);
select pg_temp.check((select count(*) from public.jobs where ad_project_id = '00000000-0000-4000-8000-000000000181') = 0,
  'other workspaces see nothing');
reset role;

-- ---------- 3. render tasks drive the ad's status ----------

insert into public.render_tasks (workspace_id, ad_project_id, ad_variant_id, format) values
  ('00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000191', '9:16'),
  ('00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000191', '1:1');
select pg_temp.check((select status = 'rendering' from public.ad_variants where id = '00000000-0000-4000-8000-000000000191'),
  'new render tasks → ad is rendering');

select pg_temp.check_error($$insert into public.render_tasks (workspace_id, ad_project_id, ad_variant_id, format) values
  ('00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000191', '9:16')$$,
  'render_tasks_variant_kind_format_key', 'one render task per ad and format');

update public.render_tasks set status = 'succeeded', output_key = 'r/916.mp4'
  where ad_variant_id = '00000000-0000-4000-8000-000000000191' and format = '9:16';
select pg_temp.check((select status = 'rendering' from public.ad_variants where id = '00000000-0000-4000-8000-000000000191'),
  'one of two done → still rendering');

update public.render_tasks set status = 'failed', error = 'ffmpeg'
  where ad_variant_id = '00000000-0000-4000-8000-000000000191' and format = '1:1';
select pg_temp.check((select status = 'failed' and error is not null from public.ad_variants where id = '00000000-0000-4000-8000-000000000191'),
  'a failed render task → ad needs retry');

update public.render_tasks set status = 'queued', error = null
  where ad_variant_id = '00000000-0000-4000-8000-000000000191' and format = '1:1';
select pg_temp.check((select status = 'rendering' and error is null from public.ad_variants where id = '00000000-0000-4000-8000-000000000191'),
  'retrying the task → rendering again');

update public.render_tasks set status = 'succeeded', output_key = 'r/11.mp4'
  where ad_variant_id = '00000000-0000-4000-8000-000000000191' and format = '1:1';
select pg_temp.check((select status = 'ready' and outputs = '{"9:16": "r/916.mp4", "1:1": "r/11.mp4"}'::jsonb
    from public.ad_variants where id = '00000000-0000-4000-8000-000000000191'),
  'all done → ready, with every format''s file');

select n as all_ad_generation_tests_passed from test_count;

rollback;
