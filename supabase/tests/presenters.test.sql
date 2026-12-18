-- Tests for the presenter library (supabase/migrations/20261218091327_presenter_library.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_presenter_tests_passed = <number of checks>.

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

-- ---------- test data: 2 users, an enabled and a hidden presenter ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'presenter-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e2', 'presenter-test-2@example.com', '{}');

insert into public.presenters (id, slug, name, gender, age_range, region, ethnicity, setting, vibe,
  languages, source_image_key, generation_prompt, enabled) values
  ('00000000-0000-4000-8000-0000000000f1', 'test-meera', 'Meera', 'female', '20s', 'india',
   'South Indian', 'kitchen', '{friendly,homely}', '{english,hindi,hinglish}',
   'presenters/test-meera/portrait.jpg', 'A photo of an invented woman…', true),
  ('00000000-0000-4000-8000-0000000000f2', 'test-hidden', 'Hidden', 'male', '30s', 'global',
   'East Asian', 'studio', '{calm}', '{english}', 'presenters/test-hidden/portrait.jpg', null, false);

-- ---------- 1. tags accept good values and refuse bad ones ----------

select pg_temp.check((select setting from public.presenters where slug = 'test-meera') = 'kitchen',
  'a fully tagged presenter can be saved');
select pg_temp.check_error($$update public.presenters set region = 'europe' where slug = 'test-meera'$$,
  'presenters_region_check', 'region is india or global');
select pg_temp.check_error($$update public.presenters set age_range = '18-25' where slug = 'test-meera'$$,
  'presenters_age_range_check', 'age range is 20s … 50s');
select pg_temp.check_error($$update public.presenters set setting = 'beach' where slug = 'test-meera'$$,
  'presenters_setting_check', 'only the 6 settings');
select pg_temp.check_error($$update public.presenters set vibe = '{friendly,grumpy}' where slug = 'test-meera'$$,
  'presenters_vibe_check', 'only known vibes');
select pg_temp.check_error($$update public.presenters set vibe = '{friendly,calm,fun,sporty,premium}' where slug = 'test-meera'$$,
  'presenters_vibe_check', 'at most 4 vibes');

-- ---------- 2. what a signed-in user can read ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', true);

select pg_temp.check(
  (select array_agg(slug) from public.presenters where slug like 'test-%') = array['test-meera'],
  'users see enabled presenters only');
select pg_temp.check(
  (select region || '/' || setting || '/' || array_to_string(vibe, ',') from public.presenters where slug = 'test-meera')
    = 'india/kitchen/friendly,homely',
  'users can read the tags');
select pg_temp.check_error($$select generation_prompt from public.presenters$$,
  'permission denied', 'users can''t read the generation prompt');
select pg_temp.check_error($$update public.presenters set name = 'X' where slug = 'test-meera'$$,
  'permission denied', 'users can''t change presenters');

-- ---------- 3. favourites ----------

insert into public.presenter_favorites (user_id, presenter_id)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1');
select pg_temp.check((select count(*) from public.presenter_favorites) = 1, 'a user can favourite a presenter');

select pg_temp.check_error($$insert into public.presenter_favorites (user_id, presenter_id)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f1')$$,
  'duplicate key', 'favouriting twice is refused (the app ignores it)');
select pg_temp.check_error($$insert into public.presenter_favorites (user_id, presenter_id)
  values ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000f1')$$,
  'row-level security', 'users can''t add favourites for someone else');
select pg_temp.check_error($$insert into public.presenter_favorites (user_id, presenter_id)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000f2')$$,
  'row-level security', 'hidden presenters can''t be favourited');

-- user 2 doesn't see user 1's favourites and can't remove them
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e2","role":"authenticated"}', true);
select pg_temp.check((select count(*) from public.presenter_favorites) = 0, 'favourites are private');
delete from public.presenter_favorites;
reset role;
select pg_temp.check((select count(*) from public.presenter_favorites
  where user_id = '00000000-0000-4000-8000-0000000000e1') = 1, 'other users can''t remove them');

-- user 1 removes their own
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', true);
delete from public.presenter_favorites where presenter_id = '00000000-0000-4000-8000-0000000000f1';
select pg_temp.check((select count(*) from public.presenter_favorites) = 0, 'a user can remove their favourite');
reset role;

-- visitors can't use favourites
set local role anon;
select pg_temp.check_error($$select * from public.presenter_favorites$$,
  'permission denied', 'visitors can''t read favourites');
reset role;

select n as all_presenter_tests_passed from test_count;

rollback;
