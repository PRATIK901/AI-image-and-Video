-- Tests for the image studio (supabase/migrations/20261219065658_image_studio.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_image_studio_tests_passed = <number of checks>.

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

-- ---------- test data: user 1 owns workspace A (a product, 3 jobs); user 2 owns B ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000006c1', 'studio-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000006c2', 'studio-test-2@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000006a1', 'Studio Test A', 'studio-test-a', '00000000-0000-4000-8000-0000000006c1'),
  ('00000000-0000-4000-8000-0000000006b1', 'Studio Test B', 'studio-test-b', '00000000-0000-4000-8000-0000000006c2');
insert into public.products (id, workspace_id, name)
  values ('00000000-0000-4000-8000-000000000611', '00000000-0000-4000-8000-0000000006a1', 'Glow Serum');
insert into public.jobs (id, workspace_id, kind, model_id, provider, input)
select j.id, '00000000-0000-4000-8000-0000000006a1', j.kind::public.job_kind, m.id, m.provider, j.input
  from (values
    ('00000000-0000-4000-8000-000000000621'::uuid, 'image', 'seedream-4.5-edit', '{}'::jsonb),
    ('00000000-0000-4000-8000-000000000622'::uuid, 'image', 'seedream-4.5-edit', '{}'::jsonb),
    ('00000000-0000-4000-8000-000000000623'::uuid, 'broll', 'kling-3.0-standard', '{"duration": "10"}'::jsonb)
  ) as j (id, kind, slug, input)
  join public.models m on m.slug = j.slug;

-- a set: 2 images from job 1, 1 from job 2; a video from job 3
insert into public.studio_images (id, workspace_id, product_id, job_id, position, kind, preset, aspect) values
  ('00000000-0000-4000-8000-000000000631', '00000000-0000-4000-8000-0000000006a1', '00000000-0000-4000-8000-000000000611', '00000000-0000-4000-8000-000000000621', 0, 'scene', 'studio-white', '1:1'),
  ('00000000-0000-4000-8000-000000000632', '00000000-0000-4000-8000-0000000006a1', '00000000-0000-4000-8000-000000000611', '00000000-0000-4000-8000-000000000621', 1, 'scene', 'studio-white', '1:1'),
  ('00000000-0000-4000-8000-000000000633', '00000000-0000-4000-8000-0000000006a1', '00000000-0000-4000-8000-000000000611', '00000000-0000-4000-8000-000000000622', 0, 'scene', 'festive-diwali', '1:1');
insert into public.studio_images (id, workspace_id, product_id, job_id, kind, aspect, source_image_id) values
  ('00000000-0000-4000-8000-000000000634', '00000000-0000-4000-8000-0000000006a1', '00000000-0000-4000-8000-000000000611', '00000000-0000-4000-8000-000000000623', 'video', '1:1', '00000000-0000-4000-8000-000000000631');

-- ---------- 1. the table's own rules ----------

select pg_temp.check_error($$insert into public.studio_images (workspace_id, kind, preset)
  values ('00000000-0000-4000-8000-0000000006a1', 'scene', 'moon-base')$$,
  'studio_images_preset_check', 'unknown scene presets are refused');
select pg_temp.check_error($$insert into public.studio_images (workspace_id, kind)
  values ('00000000-0000-4000-8000-0000000006a1', 'scene')$$,
  'studio_images_scene_check', 'a product shot needs its scene');
select pg_temp.check_error($$insert into public.studio_images (workspace_id, kind, status)
  values ('00000000-0000-4000-8000-0000000006a1', 'creative', 'ready')$$,
  'studio_images_ready_check', 'a ready item needs its file');
select pg_temp.check_error($$insert into public.studio_images (workspace_id, kind, aspect)
  values ('00000000-0000-4000-8000-0000000006a1', 'creative', '2:3')$$,
  'studio_images_aspect_check', 'unknown shapes are refused');

-- ---------- 2. a finished job fills in its items ----------

update public.jobs set status = 'succeeded', output = '{
    "files": [{"key": "workspaces/a/jobs/1/output-1.png", "contentType": "image/png"},
              {"key": "workspaces/a/jobs/1/output-2.png", "contentType": "image/png"}],
    "result": {"images": [{"url": "x", "width": 2048, "height": 2048}, {"url": "y"}]}
  }'::jsonb
  where id = '00000000-0000-4000-8000-000000000621';
select pg_temp.check(
  (select status = 'ready' and storage_key = 'workspaces/a/jobs/1/output-1.png'
      and content_type = 'image/png' and width = 2048 and height = 2048 and ready_at is not null
     from public.studio_images where id = '00000000-0000-4000-8000-000000000631'),
  'image 1 of a job gets file 1 and its size');
select pg_temp.check(
  (select status = 'ready' and storage_key = 'workspaces/a/jobs/1/output-2.png' and width is null
     from public.studio_images where id = '00000000-0000-4000-8000-000000000632'),
  'image 2 gets file 2 (no size given → empty)');

-- the model gave fewer images than asked for
update public.jobs set status = 'succeeded', output = '{"files": [], "result": {"images": []}}'::jsonb
  where id = '00000000-0000-4000-8000-000000000622';
select pg_temp.check(
  (select status = 'failed' and storage_key is null and error like '%fewer images%'
     from public.studio_images where id = '00000000-0000-4000-8000-000000000633'),
  'an item without its file fails');

-- a failed job fails its items with its error; a video gets its length from the job
update public.jobs set status = 'failed', error = 'Content policy'
  where id = '00000000-0000-4000-8000-000000000623';
select pg_temp.check(
  (select status = 'failed' and error = 'Content policy'
     from public.studio_images where id = '00000000-0000-4000-8000-000000000634'),
  'a failed job fails its items');
update public.studio_images set status = 'generating', error = null
  where id = '00000000-0000-4000-8000-000000000634';
update public.jobs set status = 'running' where id = '00000000-0000-4000-8000-000000000623';
update public.jobs set status = 'succeeded',
    output = '{"files": [{"key": "v.mp4", "contentType": "video/mp4"}], "result": {"video": {"url": "z"}}}'::jsonb
  where id = '00000000-0000-4000-8000-000000000623';
select pg_temp.check(
  (select status = 'ready' and storage_key = 'v.mp4' and duration_seconds = 10
     from public.studio_images where id = '00000000-0000-4000-8000-000000000634'),
  'a video gets its file and length');

-- finished items are never changed again (e.g. a webhook delivered twice)
update public.jobs set status = 'running' where id = '00000000-0000-4000-8000-000000000621';
update public.jobs set status = 'succeeded', output = '{"files": [{"key": "other.png"}]}'::jsonb
  where id = '00000000-0000-4000-8000-000000000621';
select pg_temp.check(
  (select storage_key = 'workspaces/a/jobs/1/output-1.png'
     from public.studio_images where id = '00000000-0000-4000-8000-000000000631'),
  'a ready item keeps its file');

-- ---------- 3. one model row per endpoint AND type ----------

select pg_temp.check(
  (select count(*) = 2 from public.models
    where endpoint_id = 'fal-ai/kling-video/v3/standard/image-to-video'
      and type in ('video', 'animation')),
  'Kling 3.0 Standard is listed for ad B-roll and for Animate');
select pg_temp.check_error($$insert into public.models (slug, name, provider, endpoint_id, type, cost_usd_per_unit, unit, credits)
  values ('kling-copy', 'Copy', 'fal', 'fal-ai/kling-video/v3/standard/image-to-video', 'video', 0.1, 'second', 0)$$,
  'models_provider_endpoint_type_key', 'but only once per type');

-- ---------- 4. who can see and change gallery items ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c2","role":"authenticated"}', true);
select pg_temp.check((select count(*) = 0 from public.studio_images
  where workspace_id = '00000000-0000-4000-8000-0000000006a1'), 'other workspaces see nothing');
delete from public.studio_images where id = '00000000-0000-4000-8000-000000000632';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c1","role":"authenticated"}', true);
select pg_temp.check((select count(*) = 4 from public.studio_images
  where workspace_id = '00000000-0000-4000-8000-0000000006a1'), 'members see their gallery (and others can''t delete it)');
select pg_temp.check_error($$insert into public.studio_images (workspace_id, kind, status, storage_key)
  values ('00000000-0000-4000-8000-0000000006a1', 'creative', 'ready', 'x.png')$$,
  'permission denied', 'users can''t add items themselves (only the server can)');
select pg_temp.check_error($$update public.studio_images set status = 'ready'
  where id = '00000000-0000-4000-8000-000000000633'$$,
  'permission denied', 'users can''t mark items ready');
delete from public.studio_images where id = '00000000-0000-4000-8000-000000000632';
select pg_temp.check((select count(*) = 3 from public.studio_images
  where workspace_id = '00000000-0000-4000-8000-0000000006a1'), 'members can delete their items');
reset role;

select n as all_image_studio_tests_passed from test_count;

rollback;
