-- Tests for share links (supabase/migrations/20261219034330_ad_library.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_ad_library_tests_passed = <number of checks>.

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
  values ('00000000-0000-4000-8000-0000000004c9', 'library-test@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000004a9', 'Library Test', 'library-test', '00000000-0000-4000-8000-0000000004c9');
insert into public.ad_projects (id, workspace_id, name, status) values
  ('00000000-0000-4000-8000-000000000481', '00000000-0000-4000-8000-0000000004a9', 'Ad one', 'active'),
  ('00000000-0000-4000-8000-000000000482', '00000000-0000-4000-8000-0000000004a9', 'Ad two', 'active');

-- ---------- 1. share ids: long and random-looking only, one ad each ----------

update public.ad_projects set share_id = 'AbCdEfGhIjKlMnOpQrStUv'
  where id = '00000000-0000-4000-8000-000000000481';
select pg_temp.check(
  (select share_id = 'AbCdEfGhIjKlMnOpQrStUv' from public.ad_projects
    where id = '00000000-0000-4000-8000-000000000481'),
  'a 22-letter base64url id is accepted');
select pg_temp.check_error(
  $$update public.ad_projects set share_id = 'abc' where id = '00000000-0000-4000-8000-000000000482'$$,
  'ad_projects_share_id_format', 'a short, guessable id is refused');
select pg_temp.check_error(
  $$update public.ad_projects set share_id = 'AbCdEfGhIjKlMnOpQrSt/../x' where id = '00000000-0000-4000-8000-000000000482'$$,
  'ad_projects_share_id_format', 'odd characters are refused');
select pg_temp.check_error(
  $$update public.ad_projects set share_id = 'AbCdEfGhIjKlMnOpQrStUv' where id = '00000000-0000-4000-8000-000000000482'$$,
  'ad_projects_share_id_idx', 'two ads never share one link');
update public.ad_projects set share_id = null where id = '00000000-0000-4000-8000-000000000481';
select pg_temp.check(
  (select count(*) = 2 from public.ad_projects
    where workspace_id = '00000000-0000-4000-8000-0000000004a9' and share_id is null),
  'stop sharing clears the id (many ads can be unshared)');

-- ---------- 2. members only (anon can't read ads; the share page uses the service role) ----------

set local role anon;
select pg_temp.check_error(
  $$select count(*) from public.ad_projects$$,
  'permission denied', 'visitors who are not signed in can''t read ads at all');
reset role;

select n as all_ad_library_tests_passed from test_count;

rollback;
