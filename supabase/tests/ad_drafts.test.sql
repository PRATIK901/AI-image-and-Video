-- Tests for create-ad drafts (supabase/migrations/20261218152108_ad_drafts.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_ad_draft_tests_passed = <number of checks>.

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

-- Runs `sql` and checks that it fails with an error message containing `expected`.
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

-- ---------- test data: user 1 owns workspace A; user 2 owns workspace B ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d7', 'draft-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000d8', 'draft-test-2@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a7', 'Draft Test A', 'draft-test-a', '00000000-0000-4000-8000-0000000000d7'),
  ('00000000-0000-4000-8000-0000000000b7', 'Draft Test B', 'draft-test-b', '00000000-0000-4000-8000-0000000000d8');

-- ---------- 1. a member saves and updates a draft ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d7","role":"authenticated"}', true);

insert into public.ad_projects (id, workspace_id, name, status, settings, created_by) values
  ('00000000-0000-4000-8000-000000000171', '00000000-0000-4000-8000-0000000000a7', 'Serum ad', 'draft',
   '{"version":1,"step":2,"tier":"standard"}', '00000000-0000-4000-8000-0000000000d7');
select pg_temp.check((select settings->>'step' from public.ad_projects where id = '00000000-0000-4000-8000-000000000171') = '2',
  'a member can save a draft with its settings');

update public.ad_projects set settings = settings || '{"step":3}' where id = '00000000-0000-4000-8000-000000000171';
select pg_temp.check((select settings->>'step' from public.ad_projects where id = '00000000-0000-4000-8000-000000000171') = '3',
  'a member can update the draft');

select pg_temp.check((select settings from public.ad_projects where id = '00000000-0000-4000-8000-000000000171') ? 'tier',
  'settings keep the other choices');

-- ---------- 2. the settings checks ----------

select pg_temp.check_error($$update public.ad_projects set settings = '[1,2]' where id = '00000000-0000-4000-8000-000000000171'$$,
  'ad_projects_settings_check', 'settings must be an object');
select pg_temp.check_error($$update public.ad_projects set settings = jsonb_build_object('notes', repeat('a', 60001))
  where id = '00000000-0000-4000-8000-000000000171'$$,
  'ad_projects_settings_check', 'settings are at most ~60 KB');

-- ---------- 3. drafts are private to the workspace ----------

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d8","role":"authenticated"}', true);
select pg_temp.check((select count(*) from public.ad_projects where id = '00000000-0000-4000-8000-000000000171') = 0,
  'other workspaces can''t see the draft');
update public.ad_projects set settings = '{}' where id = '00000000-0000-4000-8000-000000000171';
select pg_temp.check_error($$insert into public.ad_projects (workspace_id, name, status)
  values ('00000000-0000-4000-8000-0000000000a7', 'Sneaky', 'draft')$$,
  'row-level security', 'non-members can''t add drafts to a workspace');
reset role;
select pg_temp.check((select settings->>'step' from public.ad_projects where id = '00000000-0000-4000-8000-000000000171') = '3',
  'other users can''t change the draft');

-- ---------- 4. users can't mark their own ads as finished ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d7","role":"authenticated"}', true);
select pg_temp.check_error($$insert into public.ad_variants (workspace_id, project_id, status)
  values ('00000000-0000-4000-8000-0000000000a7', '00000000-0000-4000-8000-000000000171', 'ready')$$,
  'permission denied', 'users can''t set an ad''s status (only the server can)');
reset role;

select n as all_ad_draft_tests_passed from test_count;

rollback;
