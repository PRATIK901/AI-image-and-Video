-- Tests for caption saving and caption re-renders (supabase/migrations/20261218175756_captions.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_caption_tests_passed = <number of checks>.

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
  values ('00000000-0000-4000-8000-0000000003c9', 'caption-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000003a9', 'Caption Test', 'caption-test', '00000000-0000-4000-8000-0000000003c9');
insert into public.ad_projects (id, workspace_id, name, status)
  values ('00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-0000000003a9', 'Caption ad', 'active');
insert into public.ad_variants (id, workspace_id, project_id, kind, status, formats)
  values ('00000000-0000-4000-8000-000000000391', '00000000-0000-4000-8000-0000000003a9',
          '00000000-0000-4000-8000-000000000381', 'original', 'generating', '{9:16,1:1}');
insert into public.render_tasks (id, workspace_id, ad_project_id, ad_variant_id, format, input, created_at) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000003a9',
   '00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-000000000391', '9:16',
   '{"version": 2, "captions": {"style": "boxed"}}', now() - interval '2 minutes'),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-0000000003a9',
   '00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-000000000391', '1:1',
   '{"version": 2, "captions": {"style": "boxed"}}', now() - interval '1 minute');

-- ---------- 1. a render saves its caption lines ----------

select public.claim_render_task('w1');
select public.claim_render_task('w1');
select pg_temp.check(
  (select changed from public.finish_render_task('00000000-0000-4000-8000-000000000401', 'w1', true,
     p_output_key => 'renders/ad-9x16-a.mp4', p_poster_key => 'renders/poster-9x16-a.jpg',
     p_duration_seconds => 14.2, p_captions => '[{"text": "Dry skin?", "start": 0, "end": 1}]')),
  'the 9:16 render is saved');
select pg_temp.check(
  (select captions->0->>'text' = 'Dry skin?' from public.render_tasks
    where id = '00000000-0000-4000-8000-000000000401'),
  'its caption lines are kept');

-- ---------- 2. no re-render before the ad is ready ----------

select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-000000000391', '[]', 5)$$,
  'NOT_READY', 'not while a format is still rendering');

select public.finish_render_task('00000000-0000-4000-8000-000000000402', 'w1', true,
  p_output_key => 'renders/ad-1x1-a.mp4', p_captions => '[{"text": "Dry skin?", "start": 0, "end": 1}]');
select pg_temp.check(
  (select status = 'ready' from public.ad_variants where id = '00000000-0000-4000-8000-000000000391'),
  'both formats done → the ad is ready');

-- ---------- 3. re-render with edited lines ----------

select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-000000000391', '{"text": "x"}', 5)$$,
  'CUES_INVALID', 'lines must be a list');
select pg_temp.check(
  public.rerender_ad_captions('00000000-0000-4000-8000-000000000391',
    '[{"text": "Dry, tight skin?", "start": 0, "end": 1}]', 5) = 2,
  'both formats go back in the queue');
select pg_temp.check(
  (select bool_and(status = 'queued' and attempts = 0 and worker_id is null
                   and input->'captions'->>'style' = 'boxed'
                   and input->'captions'->'cues'->0->>'text' = 'Dry, tight skin?')
     from public.render_tasks where ad_variant_id = '00000000-0000-4000-8000-000000000391'),
  'the tasks carry the edited lines and keep the style');
select pg_temp.check(
  (select status = 'rendering' and caption_rerenders = 1 and captions->0->>'text' = 'Dry, tight skin?'
          and outputs ? '9:16'
     from public.ad_variants where id = '00000000-0000-4000-8000-000000000391'),
  'the ad shows "rendering", counts the edit, keeps the old video until the new one is done');
select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-000000000391', '[]', 5)$$,
  'NOT_READY', 'no second re-render while rendering');

-- ---------- 4. the limit ----------

update public.render_tasks set status = 'succeeded'
  where ad_variant_id = '00000000-0000-4000-8000-000000000391';
update public.ad_variants set caption_rerenders = 5 where id = '00000000-0000-4000-8000-000000000391';
select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-000000000391', '[]', 5)$$,
  'RERENDER_LIMIT', 'at most 5 re-renders');
select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-0000000003ff', '[]', 5)$$,
  'VARIANT_NOT_FOUND', 'unknown ad');

-- ---------- 5. only the service role ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000003c9","role":"authenticated"}', true);
select pg_temp.check_error(
  $$select public.rerender_ad_captions('00000000-0000-4000-8000-000000000391', '[]', 99)$$,
  'permission denied', 'users can''t re-render directly');
reset role;

select n as all_caption_tests_passed from test_count;

rollback;
