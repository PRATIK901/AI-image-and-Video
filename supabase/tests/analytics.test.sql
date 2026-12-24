-- Tests for analytics consent and once-only events
-- (supabase/migrations/20261224011001_analytics.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_analytics_tests_passed = <number of checks>.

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

-- ---------- test data: two people (profiles are made by the signup trigger) ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'analytics-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e2', 'analytics-test-2@example.com', '{}');

select pg_temp.check(
  (select analytics_consent from public.profiles where id = '00000000-0000-4000-8000-0000000000e1') is null,
  'a new person has not answered yet (no analytics)');

-- ---------- 1. people save their own answer, and only that ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', true);

update public.profiles set analytics_consent = 'granted', analytics_consent_at = now()
  where id = '00000000-0000-4000-8000-0000000000e1';
-- someone else's profile: Row Level Security hides it, nothing changes
update public.profiles set analytics_consent = 'granted'
  where id = '00000000-0000-4000-8000-0000000000e2';

select pg_temp.check_error($$update public.profiles set analytics_consent = 'maybe'
  where id = '00000000-0000-4000-8000-0000000000e1'$$,
  'check constraint', 'only granted / denied are valid answers');
select pg_temp.check_error($$update public.profiles set onboarded_at = now()
  where id = '00000000-0000-4000-8000-0000000000e1'$$,
  'permission denied', 'the new grant opens only the two consent columns');

-- ---------- 2. once-only keys are server only ----------

select pg_temp.check_error($$select * from public.analytics_once$$,
  'permission denied', 'people can''t read the sent-events list');
select pg_temp.check_error($$insert into public.analytics_once (key) values ('ad_ready:x')$$,
  'permission denied', 'people can''t write the sent-events list');
reset role;

select pg_temp.check(
  (select analytics_consent from public.profiles where id = '00000000-0000-4000-8000-0000000000e1') = 'granted',
  'the answer was saved');
select pg_temp.check(
  (select analytics_consent from public.profiles where id = '00000000-0000-4000-8000-0000000000e2') is null,
  'another person''s answer is untouched');

set local role service_role;
insert into public.analytics_once (key) values ('ad_ready:test');
select pg_temp.check_error($$insert into public.analytics_once (key) values ('ad_ready:test')$$,
  'duplicate key', 'a key can be claimed only once (the server sends the event once)');
select pg_temp.check_error($$insert into public.analytics_once (key) values ('')$$,
  'check constraint', 'empty keys are refused');
reset role;

select n as all_analytics_tests_passed from test_count;

rollback;
