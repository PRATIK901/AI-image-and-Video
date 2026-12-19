-- Tests for safety (supabase/migrations/20261219101816_safety.sql): "Report this ad" from share
-- pages (file_ad_report), the new model types, and who may read reports / the audit log.
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_safety_tests_passed = <number of checks>.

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
  values ('00000000-0000-4000-8000-0000000005c1', 'safety-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000005a1', 'Safety Test', 'safety-test', '00000000-0000-4000-8000-0000000005c1');
insert into public.ad_projects (id, workspace_id, name, status, share_id) values
  ('00000000-0000-4000-8000-000000000581', '00000000-0000-4000-8000-0000000005a1', 'Shared', 'active', 'SafetyShareIdAbCdEfGhIj'),
  ('00000000-0000-4000-8000-000000000582', '00000000-0000-4000-8000-0000000005a1', 'Draft', 'draft', 'SafetyDraftIdAbCdEfGhIj'),
  ('00000000-0000-4000-8000-000000000583', '00000000-0000-4000-8000-0000000005a1', 'Other', 'active', null);
insert into public.ad_variants (id, workspace_id, project_id, kind, status) values
  ('00000000-0000-4000-8000-000000000591', '00000000-0000-4000-8000-0000000005a1', '00000000-0000-4000-8000-000000000581', 'original', 'ready'),
  ('00000000-0000-4000-8000-000000000592', '00000000-0000-4000-8000-0000000005a1', '00000000-0000-4000-8000-000000000583', 'original', 'ready');

-- ---------- 1. model types for the output safety check ----------

select pg_temp.check(
  'safety_check' = any (enum_range(null::public.model_type)::text[])
    and 'frame_extract' = any (enum_range(null::public.model_type)::text[]),
  'the safety_check and frame_extract model types exist');

-- ---------- 2. file_ad_report ----------

select pg_temp.check(
  public.file_ad_report('SafetyShareIdAbCdEfGhIj', '00000000-0000-4000-8000-000000000591',
    'misleading_claims', '  cures acne  ', 'viewer@example.com', repeat('a', 64),
    'https://app/v/SafetyShareIdAbCdEfGhIj') is not null,
  'a visitor can report a shared ad');
select pg_temp.check(
  (select reporter_email = 'viewer@example.com' and details = 'cures acne'
      and workspace_id = '00000000-0000-4000-8000-0000000005a1'
      and ad_variant_id = '00000000-0000-4000-8000-000000000591' and status = 'open'
      and share_id = 'SafetyShareIdAbCdEfGhIj' and reporter_ip_hash = repeat('a', 64)
    from public.reports where share_id = 'SafetyShareIdAbCdEfGhIj'),
  'the report keeps the ad''s workspace, version, email, IP hash, and is open');
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, '  ', null)$$,
  'EMAIL_REQUIRED', 'a report needs an email');
select pg_temp.check_error(
  $$select public.file_ad_report('NoSuchShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', null)$$,
  'AD_NOT_FOUND', 'unknown share links are refused');
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyDraftIdAbCdEfGhIj', null, 'other', null, 'a@b.co', null)$$,
  'AD_NOT_FOUND', 'drafts can''t be reported through a link');
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', '00000000-0000-4000-8000-000000000592', 'other', null, 'a@b.co', null)$$,
  'VERSION_NOT_FOUND', 'a version of another ad is refused');
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', 'not-a-hash')$$,
  'reports_reporter_ip_hash_check', 'only a hash of the IP is stored');

-- 5 an hour per visitor (one is already filed above)
select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', repeat('a', 64))
  from generate_series(1, 4);
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', repeat('a', 64))$$,
  'TOO_MANY_REPORTS', 'the 6th report in an hour from one visitor is refused');
-- 30 a day per ad (from different visitors)
select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', md5(i::text) || md5(i::text))
  from generate_series(1, 25) as i;
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', repeat('b', 64))$$,
  'TOO_MANY_REPORTS', 'the 31st report about one ad in a day is refused');

-- ---------- 3. who can do what ----------

set local role anon;
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', null)$$,
  'permission denied', 'visitors can''t call file_ad_report directly (only the server)');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000005c1", "role": "authenticated"}';
select pg_temp.check_error(
  $$select public.file_ad_report('SafetyShareIdAbCdEfGhIj', null, 'other', null, 'a@b.co', null)$$,
  'permission denied', 'signed-in users can''t call it either');
select pg_temp.check(
  (select count(id) = 0 from public.reports where workspace_id = '00000000-0000-4000-8000-0000000005a1'),
  'the reported team never sees reports about its ad (reporter protected)');
select pg_temp.check_error(
  $$select reporter_ip_hash from public.reports$$,
  'permission denied', 'nobody signed in can read the IP hash');
select pg_temp.check_error(
  $$insert into public.audit_log (workspace_id, action) values ('00000000-0000-4000-8000-0000000005a1', 'moderation.text_blocked')$$,
  'permission denied', 'users can''t write the audit log (the server logs blocks)');
reset role;

select n as all_safety_tests_passed from test_count;

rollback;
