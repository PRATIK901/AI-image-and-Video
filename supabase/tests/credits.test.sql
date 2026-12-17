-- Tests for the credit functions (supabase/migrations/20261217150000_credit_functions.sql).
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK, so no test data is
-- left behind. The first failing check stops the script with "TEST FAILED: <what>".
-- On success the last result is: all_credit_tests_passed = <number of checks>.

begin;

-- ---------- tiny test helpers (temporary, gone after the transaction) ----------

create temporary table test_count (n integer not null);
insert into test_count values (0);
-- the permission checks below run as other roles, which must still be able to count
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

-- Runs `sql` and checks that it fails with error message `code`.
create function pg_temp.check_error(sql text, code text, what text) returns void
language plpgsql as $$
begin
  execute sql;
  raise exception 'TEST FAILED: % (expected error %, but it worked)', what, code;
exception
  when others then
    if sqlerrm like 'TEST FAILED:%' then
      raise;
    end if;
    perform pg_temp.check(sqlerrm = code, format('%s → expected %s, got "%s"', what, code, sqlerrm));
end;
$$;

-- ---------- test data: one user, workspace A (trial) and B, ads and jobs ----------
-- Fixed ids so every step can refer to them.
--   a… = workspace A, b… = workspace B, 1… = jobs, 5… = ad project / variants, 7… = payments

insert into auth.users (id, email, raw_user_meta_data)
  values ('00000000-0000-4000-8000-0000000000c1', 'credits-test@example.com', '{}');

insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a1', 'Credit Test A', 'credit-test-a', '00000000-0000-4000-8000-0000000000c1'),
  ('00000000-0000-4000-8000-0000000000b1', 'Credit Test B', 'credit-test-b', '00000000-0000-4000-8000-0000000000c1');

-- A gets the free trial (same row complete_onboarding writes)
insert into public.credit_ledger (workspace_id, amount, type, note)
  values ('00000000-0000-4000-8000-0000000000a1', 600, 'trial', 'Free trial');

insert into public.ad_projects (id, workspace_id, name)
  values ('00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-0000000000a1', 'Serum ad');
insert into public.ad_variants (id, workspace_id, project_id, tier) values
  ('00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000051', 'standard'),
  ('00000000-0000-4000-8000-000000000053', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000051', 'premium');

-- jobs: 11 standard (with ad), 12 premium (with ad), 13 + 14 standard, 15 in workspace B
insert into public.jobs (id, workspace_id, ad_variant_id, kind, model_id, provider)
select v.id::uuid, v.ws::uuid, v.variant::uuid, 'avatar', m.id, 'fal'
from (values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000052', 'flashtalk'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000053', 'kling-avatar-v2-pro'),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-0000000000a1', null, 'flashtalk'),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-0000000000a1', null, 'flashtalk'),
  ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-0000000000b1', null, 'flashtalk')
) as v (id, ws, variant, slug)
join public.models m on m.slug = v.slug;

select pg_temp.check((select count(*) from public.jobs where id::text like '00000000-0000-4000-8000-0000000000__') = 5,
  'setup: 5 test jobs (seeded models flashtalk + kling-avatar-v2-pro exist)');

-- ---------- 1. balance and trial ----------

select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a1') = 600, 'balance starts at 600 (trial)');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000b1') = 0, 'empty workspace has balance 0');
select pg_temp.check(public.has_trial_only('00000000-0000-4000-8000-0000000000a1'), 'A is trial-only');

-- ---------- 2. reserve ----------

select pg_temp.check(r.balance = 400 and r.watermark, 'reserve 200 → balance 400, watermark on (trial)')
from public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 200, '00000000-0000-4000-8000-000000000011') r;

select pg_temp.check((select watermarked from public.ad_variants where id = '00000000-0000-4000-8000-000000000052'),
  'trial reserve marks the ad as watermarked');
select pg_temp.check((select credits_reserved from public.jobs where id = '00000000-0000-4000-8000-000000000011') = 200,
  'reserve saves the amount on the job');

select pg_temp.check(r.balance = 400
    and r.ledger_id = (select id from public.credit_ledger where job_id = '00000000-0000-4000-8000-000000000011' and type = 'reserve'),
  'reserving the same job again returns the first reservation (no double charge)')
from public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 200, '00000000-0000-4000-8000-000000000011') r;

select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 300, '00000000-0000-4000-8000-000000000011')$$,
  'ALREADY_RESERVED', 'same job, different amount');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 1000, '00000000-0000-4000-8000-000000000012')$$,
  'TRIAL_STANDARD_ONLY', 'trial credits can''t pay for a Premium ad');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 500, '00000000-0000-4000-8000-000000000013')$$,
  'INSUFFICIENT_CREDITS', 'reserve more than the balance');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 0, '00000000-0000-4000-8000-000000000013')$$,
  'INVALID_AMOUNT', 'reserve 0 credits');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 50, '00000000-0000-4000-8000-000000000015')$$,
  'JOB_NOT_FOUND', 'job of another workspace');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000ff', 50, '00000000-0000-4000-8000-000000000013')$$,
  'WORKSPACE_NOT_FOUND', 'unknown workspace');

-- ---------- 3. commit ----------

select pg_temp.check(r.balance = 400 and not r.already_committed, 'commit → balance stays 400 (credits spent)')
from public.commit_credits('00000000-0000-4000-8000-000000000011') r;
select pg_temp.check(r.already_committed, 'committing twice is safe')
from public.commit_credits('00000000-0000-4000-8000-000000000011') r;
select pg_temp.check_error($$select public.refund_credits('00000000-0000-4000-8000-000000000011', 'late webhook')$$,
  'ALREADY_COMMITTED', 'can''t refund a finished job');
select pg_temp.check_error($$select public.commit_credits('00000000-0000-4000-8000-000000000099')$$,
  'NO_RESERVATION', 'commit a job without reservation');

-- ---------- 4. refund ----------

select pg_temp.check(r.balance = 200, 'reserve another 200 → balance 200')
from public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 200, '00000000-0000-4000-8000-000000000013') r;
select pg_temp.check(r.refunded = 200 and r.balance = 400 and not r.already_refunded, 'refund → 200 back, balance 400')
from public.refund_credits('00000000-0000-4000-8000-000000000013', 'Provider error') r;
select pg_temp.check(r.already_refunded and r.balance = 400, 'refunding twice gives nothing extra')
from public.refund_credits('00000000-0000-4000-8000-000000000013', 'Provider error') r;
select pg_temp.check((select note from public.credit_ledger where job_id = '00000000-0000-4000-8000-000000000013' and type = 'refund') = 'Provider error',
  'refund keeps the reason');
select pg_temp.check_error($$select public.commit_credits('00000000-0000-4000-8000-000000000013')$$,
  'ALREADY_REFUNDED', 'can''t commit a refunded job');
select pg_temp.check_error($$select public.refund_credits('00000000-0000-4000-8000-000000000099', 'x')$$,
  'NO_RESERVATION', 'refund a job without reservation');
select pg_temp.check((select reserved from public.workspace_credit_balance where workspace_id = '00000000-0000-4000-8000-0000000000a1') = 0,
  'nothing is still held after commit + refund');

-- ---------- 5. grants and top-ups ----------

select pg_temp.check(r.balance = 1400 and not r.already_granted, 'top-up 1000 → balance 1400')
from public.grant_credits('00000000-0000-4000-8000-0000000000a1', 1000, 'topup', 'Growth plan') r;
select pg_temp.check(not public.has_trial_only('00000000-0000-4000-8000-0000000000a1'), 'after a top-up A is no longer trial-only');
select pg_temp.check(r.balance = 400 and not r.watermark, 'paid credits can make a Premium ad, no watermark')
from public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 1000, '00000000-0000-4000-8000-000000000012') r;

insert into public.payments (id, workspace_id, provider, amount_minor, currency, status, credits) values
  ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-0000000000a1', 'manual', 199900, 'INR', 'succeeded', 2000),
  ('00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-0000000000b1', 'manual', 199900, 'INR', 'succeeded', 2000);
select pg_temp.check(r.balance = 2400 and not r.already_granted, 'top-up from a payment → 2400')
from public.grant_credits('00000000-0000-4000-8000-0000000000a1', 2000, 'topup', 'Starter plan', '00000000-0000-4000-8000-000000000071') r;
select pg_temp.check(r.balance = 2400 and r.already_granted, 'the same payment never tops up twice')
from public.grant_credits('00000000-0000-4000-8000-0000000000a1', 2000, 'topup', 'Starter plan', '00000000-0000-4000-8000-000000000071') r;
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', 2000, 'topup', 'x', '00000000-0000-4000-8000-000000000072')$$,
  'PAYMENT_NOT_FOUND', 'payment of another workspace');

select pg_temp.check(r.balance = 2300, 'admin removes 100 (correction) → 2300')
from public.grant_credits('00000000-0000-4000-8000-0000000000a1', -100, 'grant', 'Duplicate top-up') r;
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', -5000, 'grant', 'too much')$$,
  'INSUFFICIENT_CREDITS', 'a grant can''t make the balance negative');
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', 100, 'grant', ' ')$$,
  'NOTE_REQUIRED', 'admin grant without a reason');
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', 100, 'reserve', 'x')$$,
  'INVALID_TYPE', 'only topup / grant');
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', 0, 'topup', 'x')$$,
  'INVALID_AMOUNT', 'top-up of 0');
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', -10, 'topup', 'x')$$,
  'INVALID_AMOUNT', 'negative top-up');
select pg_temp.check((select count(*) from public.audit_log where workspace_id = '00000000-0000-4000-8000-0000000000a1'
    and action in ('credits.topped_up', 'credits.granted')) = 3,
  'every top-up and grant is in the audit log');

-- ---------- 6. the ledger adds up ----------

select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a1')
    = (select balance from public.workspace_credit_balance where workspace_id = '00000000-0000-4000-8000-0000000000a1'),
  'get_balance matches the balance view');
select pg_temp.check((select reserved from public.workspace_credit_balance where workspace_id = '00000000-0000-4000-8000-0000000000a1') = 1000,
  'the Premium job''s 1000 credits are shown as held');

-- ---------- 7. only the server may call the functions ----------

set local role authenticated;
select pg_temp.check_error($$select public.get_balance('00000000-0000-4000-8000-0000000000a1')$$,
  'permission denied for function get_balance', 'signed-in users can''t call get_balance');
select pg_temp.check_error($$select public.grant_credits('00000000-0000-4000-8000-0000000000a1', 1000000, 'grant', 'free money')$$,
  'permission denied for function grant_credits', 'signed-in users can''t grant themselves credits');
select pg_temp.check_error($$select public.reserve_credits('00000000-0000-4000-8000-0000000000a1', 1, '00000000-0000-4000-8000-000000000014')$$,
  'permission denied for function reserve_credits', 'signed-in users can''t reserve');
reset role;
set local role anon;
select pg_temp.check_error($$select public.refund_credits('00000000-0000-4000-8000-000000000012', 'x')$$,
  'permission denied for function refund_credits', 'visitors can''t refund');
reset role;
set local role service_role;
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a1') = 2300, 'the service role can call them');
reset role;

-- ---------- done ----------

select n as all_credit_tests_passed from test_count;

rollback;
