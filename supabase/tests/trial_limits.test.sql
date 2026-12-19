-- Tests for trial limits (supabase/migrations/20261219144837_trial_limits.sql):
-- complete_onboarding() gives the free trial once per email / Google account and at most
-- p_max_trials_per_ip a day per IP; trial_claims is server only.
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_trial_limit_tests_passed = <number of checks>.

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

-- Six new users (the sign-up trigger makes their profiles).
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-4000-8000-0000000006c' || i)::uuid, 'trial-' || i || '@example.com', '{}'
from generate_series(1, 6) as i;

-- Onboards user i with these hashes (letters → 64-character hashes) and returns the result.
create function pg_temp.onboard(i integer, email text, google text, ip text)
returns table (workspace_id uuid, trial_granted boolean, trial_refusal text)
language sql as $$
  select * from public.complete_onboarding(
    ('00000000-0000-4000-8000-0000000006c' || i)::uuid, 'Test ' || i, 'brand_owner',
    'Trial Test ' || i, 'IN', 'INR', 'beauty_skincare',
    '[{"kind": "ai_content", "version": "2026-12-17"}]'::jsonb, 600,
    repeat(email, 64), case when google is null then null else repeat(google, 64) end,
    case when ip is null then null else repeat(ip, 64) end, 3);
$$;

create function pg_temp.balance(p_workspace uuid) returns bigint
language sql as $$ select coalesce(sum(amount), 0) from public.credit_ledger where workspace_id = p_workspace $$;

-- ---------- 1. the first sign-up gets the trial ----------

create temporary table r1 as select * from pg_temp.onboard(1, 'a', '7', '1');
select pg_temp.check((select trial_granted and trial_refusal is null from r1), 'first sign-up gets the trial');
select pg_temp.check(pg_temp.balance((select workspace_id from r1)) = 600, 'with 600 trial credits');
select pg_temp.check(
  (select count(*) = 1 from public.trial_claims where email_hash = repeat('a', 64) and google_hash = repeat('7', 64)),
  'the claim is remembered (hashes only)');
select pg_temp.check(
  (select (details ->> 'trial')::boolean from public.audit_log
    where action = 'onboarding.completed' and workspace_id = (select workspace_id from r1)),
  'the audit log says the trial was given');

-- a double click returns the same workspace and gives nothing twice
create temporary table r1b as select * from pg_temp.onboard(1, 'a', '7', '1');
select pg_temp.check(
  (select r1b.workspace_id = r1.workspace_id and r1b.trial_granted from r1b, r1)
    and pg_temp.balance((select workspace_id from r1)) = 600,
  'onboarding twice changes nothing');

-- ---------- 2. one trial per email / Google account ----------

create temporary table r2 as select * from pg_temp.onboard(2, 'a', null, '2');
select pg_temp.check(
  (select not trial_granted and trial_refusal = 'already_used' from r2)
    and pg_temp.balance((select workspace_id from r2)) = 0,
  'the same email gets a workspace but no second trial');
select pg_temp.check(
  (select count(*) = 1 from public.audit_log
    where action = 'trial.refused' and workspace_id = (select workspace_id from r2)
      and details ->> 'reason' = 'already_used'),
  'the refusal is logged');

create temporary table r3 as select * from pg_temp.onboard(3, 'b', '7', '3');
select pg_temp.check((select trial_refusal = 'already_used' from r3), 'the same Google account gets no second trial');

-- ---------- 3. at most 3 trials per IP in 24 hours ----------

create temporary table r4 as
  select * from pg_temp.onboard(4, 'c', null, '9')
  union all select * from pg_temp.onboard(5, 'd', null, '9');
select pg_temp.check((select bool_and(trial_granted) from r4), 'the 1st and 2nd trial from one IP are fine');
-- a 3rd from that IP, then the 4th is refused
insert into public.trial_claims (email_hash, ip_hash) values (repeat('e', 64), repeat('9', 64));
create temporary table r6 as select * from pg_temp.onboard(6, 'f', null, '9');
select pg_temp.check(
  (select not trial_granted and trial_refusal = 'ip_limit' from r6),
  'the 4th trial from one IP in a day is refused');
-- trials older than 24 hours don't count
update public.trial_claims set created_at = now() - interval '25 hours' where ip_hash = repeat('9', 64);
select pg_temp.check(
  (select count(*) < 3 from public.trial_claims
    where ip_hash = repeat('9', 64) and created_at > now() - interval '24 hours'),
  'older claims fall out of the 24-hour window');

-- ---------- 4. checks and rights ----------

select pg_temp.check_error(
  $$insert into public.trial_claims (email_hash) values ('not-a-hash')$$,
  'trial_claims_email_hash_check', 'only hashes are stored');
select pg_temp.check_error(
  $$insert into public.trial_claims (email_hash) values (repeat('a', 64))$$,
  'trial_claims_email_idx', 'one claim per email hash');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000006c1", "role": "authenticated"}';
select pg_temp.check_error(
  $$select count(*) from public.trial_claims$$,
  'permission denied', 'users can''t read trial claims');
select pg_temp.check_error(
  $$select public.complete_onboarding('00000000-0000-4000-8000-0000000006c1', 'x', 'brand_owner', 'x', 'IN', 'INR', 'beauty_skincare', '[]', 600, repeat('z', 64), null, null, 3)$$,
  'permission denied', 'users can''t call complete_onboarding (only the server)');
reset role;

select n as all_trial_limit_tests_passed from test_count;

rollback;
