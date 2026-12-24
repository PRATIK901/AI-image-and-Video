-- Tests for the beta program (supabase/migrations/20261224081934_beta_program.sql): invite
-- codes, referral codes, referral rewards, bonus credits and who may use them.
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK. The first failing check
-- stops the script with "TEST FAILED: <what>". On success the last result is:
-- all_beta_tests_passed = <number of checks>.

begin;

-- ---------- tiny test helpers ----------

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
    perform pg_temp.check(sqlerrm like '%' || expected || '%',
      format('%s → expected "%s", got "%s"', what, expected, sqlerrm));
end;
$$;

create function pg_temp.act_as(user_id uuid) returns void
language plpgsql as $$
begin
  if user_id is null then
    execute 'reset role';
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
end;
$$;

-- ---------- test data ----------
-- referrer R = workspace ...a8 (owner ...d8), friend F = ...b8 (owner ...e8, got the trial),
-- old team O = ...c8 (owner ...d8 too, no trial)

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d8', 'beta-test-r@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e8', 'beta-test-f@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a8', 'Beta Test R', 'beta-test-r', '00000000-0000-4000-8000-0000000000d8'),
  ('00000000-0000-4000-8000-0000000000b8', 'Beta Test F', 'beta-test-f', '00000000-0000-4000-8000-0000000000e8'),
  ('00000000-0000-4000-8000-0000000000c8', 'Beta Test O', 'beta-test-o', '00000000-0000-4000-8000-0000000000d8');
insert into public.credit_ledger (workspace_id, amount, type, note) values
  ('00000000-0000-4000-8000-0000000000a8', 600, 'trial', 'Free trial'),
  ('00000000-0000-4000-8000-0000000000b8', 600, 'trial', 'Free trial');

insert into public.invite_codes (code, credits, max_uses) values ('BETA-TEST', 400, 2);
insert into public.invite_codes (code, credits, max_uses, expires_at) values ('BETA-OLD', 400, 5, now() - interval '1 day');
insert into public.invite_codes (code, credits, max_uses, active) values ('BETA-OFF', 400, 5, false);

-- ---------- 1. invite codes ----------

select pg_temp.check(
  (select credits = 400 from public.redeem_invite_code(
    '00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-0000000000d8', ' beta-test ')),
  'a code works in any case and spacing and adds its credits');
select pg_temp.check(
  (select type = 'bonus' and amount = 400 from public.credit_ledger
   where workspace_id = '00000000-0000-4000-8000-0000000000a8' and note = 'Invite code BETA-TEST'),
  'the credits are a bonus row');
select pg_temp.check(public.has_trial_only('00000000-0000-4000-8000-0000000000a8'),
  'bonus credits keep the free trial''s limits');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a8') = 1000, 'balance = trial + bonus');
select pg_temp.check((select uses = 1 from public.invite_codes where code = 'BETA-TEST'), 'the use is counted');

select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000a8',
  '00000000-0000-4000-8000-0000000000d8', 'BETA-OFF')$$, 'INVITE_NOT_FOUND', 'a turned-off code doesn''t work');
select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000b8',
  '00000000-0000-4000-8000-0000000000e8', 'NOPE-NOPE')$$, 'INVITE_NOT_FOUND', 'an unknown code doesn''t work');
select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000b8',
  '00000000-0000-4000-8000-0000000000e8', 'BETA-OLD')$$, 'INVITE_EXPIRED', 'an expired code doesn''t work');
select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000a8',
  '00000000-0000-4000-8000-0000000000d8', 'BETA-TEST')$$, 'INVITE_ALREADY_REDEEMED', 'one code per workspace');

select public.redeem_invite_code('00000000-0000-4000-8000-0000000000b8', '00000000-0000-4000-8000-0000000000e8', 'BETA-TEST');
select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000c8',
  '00000000-0000-4000-8000-0000000000d8', 'BETA-TEST')$$, 'INVITE_USED_UP', 'a used-up code doesn''t work');
select pg_temp.check((select count(*) = 2 from public.invite_redemptions r
  join public.invite_codes c on c.id = r.invite_code_id where c.code = 'BETA-TEST'), 'both uses are recorded');
select pg_temp.check((select count(*) = 2 from public.audit_log where action = 'credits.invite_redeemed'
  and workspace_id in ('00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-0000000000b8')),
  'each use is in the audit log');

-- ---------- 2. referral codes and recording a friend ----------

select pg_temp.check(public.ensure_referral_code('00000000-0000-4000-8000-0000000000a8', 'betatest1') = 'betatest1',
  'the first code is saved');
select pg_temp.check(public.ensure_referral_code('00000000-0000-4000-8000-0000000000a8', 'betatest2') = 'betatest1',
  'the workspace keeps its first code');
select pg_temp.check_error($$select public.ensure_referral_code('00000000-0000-4000-8000-0000000000b8', 'betatest1')$$,
  'duplicate key', 'two workspaces can''t share a code');

select pg_temp.check(public.record_referral('unknown99', '00000000-0000-4000-8000-0000000000b8',
  '00000000-0000-4000-8000-0000000000e8') = 'unknown_code', 'an unknown code records nothing');
select pg_temp.check(public.record_referral('betatest1', '00000000-0000-4000-8000-0000000000c8',
  '00000000-0000-4000-8000-0000000000d8') = 'self', 'the referrer''s own people don''t count');
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000f8', 'beta-test-g@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000f9', 'Beta Test G', 'beta-test-g', '00000000-0000-4000-8000-0000000000f8');
select pg_temp.check(public.record_referral('betatest1', '00000000-0000-4000-8000-0000000000f9',
  '00000000-0000-4000-8000-0000000000f8') = 'not_new', 'a workspace without the free trial doesn''t count');
select pg_temp.check(public.record_referral('BETATEST1', '00000000-0000-4000-8000-0000000000b8',
  '00000000-0000-4000-8000-0000000000e8') = 'recorded', 'a new person is recorded');
select pg_temp.check(public.record_referral('betatest1', '00000000-0000-4000-8000-0000000000b8',
  '00000000-0000-4000-8000-0000000000e8') = 'already', 'only once');

-- ---------- 3. the reward after the friend's first finished ad ----------

select pg_temp.check(not public.reward_referral('00000000-0000-4000-8000-0000000000b8', 200, 25),
  'no reward before an ad is ready');
insert into public.ad_projects (id, workspace_id, name, status, settings) values
  ('00000000-0000-4000-8000-000000000981', '00000000-0000-4000-8000-0000000000b8', 'First ad', 'active', '{}');
insert into public.ad_variants (workspace_id, project_id, kind, status, script) values
  ('00000000-0000-4000-8000-0000000000b8', '00000000-0000-4000-8000-000000000981', 'original', 'ready', 'Hi');

select pg_temp.check(public.reward_referral('00000000-0000-4000-8000-0000000000b8', 200, 25), 'rewarded');
select pg_temp.check(not public.reward_referral('00000000-0000-4000-8000-0000000000b8', 200, 25), 'only once');
select pg_temp.check(
  (select count(*) = 1 from public.credit_ledger where workspace_id = '00000000-0000-4000-8000-0000000000a8'
     and type = 'bonus' and amount = 200)
  and (select count(*) = 1 from public.credit_ledger where workspace_id = '00000000-0000-4000-8000-0000000000b8'
     and type = 'bonus' and amount = 200),
  'both workspaces got 200 bonus credits');
select pg_temp.check((select status = 'rewarded' and referrer_ledger_id is not null and referred_ledger_id is not null
  from public.referrals where referred_workspace_id = '00000000-0000-4000-8000-0000000000b8'), 'the referral is closed');
select pg_temp.check_error($$select public.reward_referral('00000000-0000-4000-8000-0000000000b8', 0, 25)$$,
  'INVALID_AMOUNT', 'the amount is checked');

-- the referrer's limit: the friend still gets theirs
update public.referrals set status = 'pending', referrer_ledger_id = null, referred_ledger_id = null
  where referred_workspace_id = '00000000-0000-4000-8000-0000000000b8';
select pg_temp.check(public.reward_referral('00000000-0000-4000-8000-0000000000b8', 200, 0), 'rewarded with limit 0');
select pg_temp.check((select referrer_ledger_id is null and referred_ledger_id is not null and refusal is not null
  from public.referrals where referred_workspace_id = '00000000-0000-4000-8000-0000000000b8'),
  'over the limit: only the friend gets credits');

-- ---------- 4. bonus credits don't expire with the trial ----------

select pg_temp.check(public.expire_credits('00000000-0000-4000-8000-0000000000a8', now() + interval '15 days') = 600,
  'only the trial''s 600 expire');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a8') = 600,
  'invite (400) + referral (200) credits stay');

-- ---------- 5. users can't touch any of it ----------

insert into public.feedback (workspace_id, message) values ('00000000-0000-4000-8000-0000000000a8', 'Beta test');
select pg_temp.act_as('00000000-0000-4000-8000-0000000000d8');
select pg_temp.check_error($$select public.redeem_invite_code('00000000-0000-4000-8000-0000000000a8',
  '00000000-0000-4000-8000-0000000000d8', 'BETA-TEST')$$, 'permission denied', 'users can''t call redeem_invite_code');
select pg_temp.check_error($$select public.reward_referral('00000000-0000-4000-8000-0000000000a8', 200, 25)$$,
  'permission denied', 'users can''t call reward_referral');
select pg_temp.check_error($$select count(*) from public.invite_codes$$, 'permission denied', 'users can''t read invite codes');
select pg_temp.check_error($$select count(*) from public.referrals$$, 'permission denied', 'users can''t read referrals');
select pg_temp.check_error($$select count(*) from public.feedback$$, 'permission denied', 'users can''t read feedback, even their own');
select pg_temp.check_error($$insert into public.feedback (workspace_id, message)
  values ('00000000-0000-4000-8000-0000000000a8', 'x')$$, 'permission denied', 'users can''t write feedback directly');
update public.profiles set whats_new_seen = '2026-12-24-beta' where id = '00000000-0000-4000-8000-0000000000d8';
select pg_temp.check((select whats_new_seen = '2026-12-24-beta' from public.profiles
  where id = '00000000-0000-4000-8000-0000000000d8'), 'people save their own "What''s new" mark');
select pg_temp.act_as(null);

select n as all_beta_tests_passed from test_count;

rollback;
