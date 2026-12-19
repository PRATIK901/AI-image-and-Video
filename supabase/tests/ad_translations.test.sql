-- Tests for translations (supabase/migrations/20261219043854_ad_translations.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_translation_tests_passed = <number of checks>.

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

insert into auth.users (id, email, raw_user_meta_data)
  values ('00000000-0000-4000-8000-0000000005c9', 'translation-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000005a9', 'Translation Test', 'translation-test', '00000000-0000-4000-8000-0000000005c9');
insert into public.ad_projects (id, workspace_id, name, status)
  values ('00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-0000000005a9', 'Translated ad', 'active');
insert into public.ad_variants (id, workspace_id, project_id, kind, status, formats, language)
  values ('00000000-0000-4000-8000-000000000591', '00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', 'original', 'ready', '{9:16}', 'english');

-- ---------- 1. a translation says which version it translates, once per language ----------

select pg_temp.check_error(
  $$insert into public.ad_variants (workspace_id, project_id, kind, language)
    values ('00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', 'translation', 'hindi')$$,
  'ad_variants_translation_parent_check', 'a translation without its version is refused');
insert into public.ad_variants (id, workspace_id, project_id, kind, parent_variant_id, status, formats, language)
  values ('00000000-0000-4000-8000-000000000592', '00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', 'translation', '00000000-0000-4000-8000-000000000591', 'generating', '{9:16,1:1}', 'hindi');
select pg_temp.check(true, 'a translation of a version is saved');
select pg_temp.check_error(
  $$insert into public.ad_variants (workspace_id, project_id, kind, parent_variant_id, language)
    values ('00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', 'translation', '00000000-0000-4000-8000-000000000591', 'hindi')$$,
  'ad_variants_translation_language_key', 'a second Hindi translation of the same version is refused');
insert into public.ad_variants (workspace_id, project_id, kind, parent_variant_id, language)
  values ('00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', 'translation', '00000000-0000-4000-8000-000000000591', 'hinglish');
select pg_temp.check(true, 'another language of the same version is fine');

-- ---------- 2. worker task kinds ----------

select pg_temp.check_error(
  $$insert into public.render_tasks (workspace_id, ad_project_id, ad_variant_id, kind, format)
    values ('00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-000000000592', 'dub', '9:16')$$,
  'render_tasks_kind_check', 'unknown task kinds are refused');
insert into public.render_tasks (id, workspace_id, ad_project_id, ad_variant_id, kind, format, input)
  values ('00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-000000000592', 'lipsync_prep', '9:16', '{"version": 1}');
select pg_temp.check(
  (select status = 'generating' from public.ad_variants where id = '00000000-0000-4000-8000-000000000592'),
  'a lip-sync prep task does not change the ad''s status');
update public.render_tasks set status = 'succeeded', output_key = 'pieces.json'
  where id = '00000000-0000-4000-8000-000000000601';
select pg_temp.check(
  (select status = 'generating' and outputs = '{}'::jsonb from public.ad_variants where id = '00000000-0000-4000-8000-000000000592'),
  'a finished cut does not make the ad "ready"');
select pg_temp.check_error(
  $$insert into public.render_tasks (workspace_id, ad_project_id, ad_variant_id, kind, format)
    values ('00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-000000000592', 'lipsync_prep', '9:16')$$,
  'render_tasks_variant_kind_format_key', 'one cut per translation');

-- the render tasks (same format as the cut is fine) decide the status, as before
insert into public.render_tasks (id, workspace_id, ad_project_id, ad_variant_id, kind, format, input) values
  ('00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-000000000592', 'render', '9:16', '{"version": 3}'),
  ('00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-0000000005a9', '00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-000000000592', 'render', '1:1', '{"version": 3}');
select pg_temp.check(
  (select status = 'rendering' from public.ad_variants where id = '00000000-0000-4000-8000-000000000592'),
  'render tasks show "rendering"');
update public.render_tasks set status = 'succeeded', output_key = 'ad-' || format::text || '.mp4'
  where ad_variant_id = '00000000-0000-4000-8000-000000000592' and kind = 'render';
select pg_temp.check(
  (select status = 'ready' and outputs = '{"9:16": "ad-9:16.mp4", "1:1": "ad-1:1.mp4"}'::jsonb
     from public.ad_variants where id = '00000000-0000-4000-8000-000000000592'),
  'all render tasks done → ready, with only the videos as outputs');

-- ---------- 3. a caption edit re-renders the videos, never the cut ----------

select pg_temp.check(
  public.rerender_ad_captions('00000000-0000-4000-8000-000000000592', '[{"text": "नमस्ते", "start": 0, "end": 1}]'::jsonb, 3) = 2,
  'a caption edit queues the 2 render tasks');
select pg_temp.check(
  (select status = 'succeeded' and input = '{"version": 1}'::jsonb
     from public.render_tasks where id = '00000000-0000-4000-8000-000000000601'),
  'the lip-sync prep task is left alone');

select n as all_translation_tests_passed from test_count;

rollback;
