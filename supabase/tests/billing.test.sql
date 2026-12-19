-- Tests for billing (supabase/migrations/20261219152500_billing.sql): credit expiry, plan and
-- top-up payments, cancelling and the daily plan check.
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK, so no test data is
-- left behind. The first failing check stops the script with "TEST FAILED: <what>".
-- On success the last result is: all_billing_tests_passed = <number of checks>.
-- Inside one transaction now() never changes, so "later" is now() + an interval.

begin;

-- ---------- tiny test helpers (temporary, gone after the transaction) ----------

create temporary table test_count (n integer not null);
insert into test_count values (0);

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
    perform pg_temp.check(sqlerrm like code, format('%s → expected %s, got "%s"', what, code, sqlerrm));
end;
$$;

-- ---------- test data: one user, workspaces A and B, a plan ----------
--   a1 = workspace A (free trial), b1 = workspace B (pays for a plan)

insert into auth.users (id, email, raw_user_meta_data)
  values ('00000000-0000-4000-8000-0000000000c1', 'billing-test@example.com', '{}');

insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a1', 'Billing Test A', 'billing-test-a', '00000000-0000-4000-8000-0000000000c1'),
  ('00000000-0000-4000-8000-0000000000b1', 'Billing Test B', 'billing-test-b', '00000000-0000-4000-8000-0000000000c1');

insert into public.plans (id, name, credits_per_period, price_inr_paise, price_usd_cents)
  values ('billing-test-plan', 'Test plan', 2000, 199900, 2900);

-- ---------- 1. trial credits get an expiry date; the ledger checks the new columns ----------

insert into public.credit_ledger (workspace_id, amount, type, note)
  values ('00000000-0000-4000-8000-0000000000a1', 600, 'trial', 'Free trial');

select pg_temp.check(
  (select expires_at = created_at + interval '14 days' from public.credit_ledger
   where workspace_id = '00000000-0000-4000-8000-0000000000a1' and type = 'trial'),
  'trial credits expire 14 days after they are given');

select pg_temp.check_error(
  $$insert into public.credit_ledger (workspace_id, amount, type, note)
    values ('00000000-0000-4000-8000-0000000000a1', 5, 'expire', 'x')$$,
  '%credit_ledger_amount_check%', 'an expire row must take credits away');

select pg_temp.check_error(
  $$insert into public.credit_ledger (workspace_id, amount, type, note, expires_at)
    values ('00000000-0000-4000-8000-0000000000a1', -5, 'grant', 'x', now() + interval '1 day')$$,
  '%credit_ledger_expires_check%', 'only rows that add credits can expire');

-- ---------- 2. expire_credits: the unused part expires, once ----------

select pg_temp.check(
  public.expire_credits('00000000-0000-4000-8000-0000000000a1', now()) = 0,
  'nothing expires before its date');

-- A spends 250 of the 600 (a negative correction stands in for a job)
select public.grant_credits('00000000-0000-4000-8000-0000000000a1', -250, 'grant', 'Test spend', null);

select pg_temp.check(
  public.expire_credits('00000000-0000-4000-8000-0000000000a1', now() + interval '15 days') = 350,
  'after 14 days the unused 350 trial credits expire');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a1') = 0,
  'the balance is 0 after the trial expired');
select pg_temp.check(
  (select note from public.credit_ledger
   where workspace_id = '00000000-0000-4000-8000-0000000000a1' and type = 'expire') = 'Free-trial credits expired',
  'the expire row says the free trial expired');
select pg_temp.check(
  exists (select 1 from public.audit_log
          where workspace_id = '00000000-0000-4000-8000-0000000000a1' and action = 'credits.expired'),
  'expiring is written to the audit log');
select pg_temp.check(
  public.expire_credits('00000000-0000-4000-8000-0000000000a1', now() + interval '16 days') = 0,
  'a batch expires only once');
select pg_temp.check(
  (select count(*) from public.credit_lot_expiries
   where workspace_id = '00000000-0000-4000-8000-0000000000a1') = 1,
  'the trial batch is marked as handled');

-- ---------- 3. record_plan_payment ----------

-- B has a bonus that never expires
select public.grant_credits('00000000-0000-4000-8000-0000000000b1', 100, 'grant', 'Beta bonus', null);

create temporary table paid1 as
select * from public.record_plan_payment(
  '00000000-0000-4000-8000-0000000000b1', 'billing-test-plan', 'manual', ' UTR-1 ', null,
  199900, 'INR', 2000, now(), now() + interval '1 month', now() + interval '2 months',
  'Test plan, month 1', '00000000-0000-4000-8000-0000000000c1');

select pg_temp.check((select balance = 2100 and not already_recorded from paid1),
  'a plan payment adds the plan''s credits');
select pg_temp.check(
  (select status = 'active' and plan_id = 'billing-test-plan'
          and current_period_end = now() + interval '1 month'
   from public.subscriptions where workspace_id = '00000000-0000-4000-8000-0000000000b1'),
  'the plan is active until the end of the month');
select pg_temp.check(
  (select provider_payment_id = 'UTR-1' and status = 'succeeded' and amount_minor = 199900
   from public.payments where workspace_id = '00000000-0000-4000-8000-0000000000b1'),
  'the payment is saved with its trimmed reference');
select pg_temp.check(
  (select expires_at = now() + interval '2 months' and type = 'topup'
   from public.credit_ledger where id = (select ledger_id from paid1)),
  'plan credits last the month + 1 more month');
select pg_temp.check(public.has_trial_only('00000000-0000-4000-8000-0000000000b1') = false,
  'a paid plan ends the trial limits');
select pg_temp.check(
  exists (select 1 from public.audit_log
          where workspace_id = '00000000-0000-4000-8000-0000000000b1' and action = 'billing.plan_paid'),
  'plan payments are written to the audit log');

-- the same payment again changes nothing
select pg_temp.check(
  (select balance = 2100 and already_recorded from public.record_plan_payment(
    '00000000-0000-4000-8000-0000000000b1', 'billing-test-plan', 'manual', 'UTR-1', null,
    199900, 'INR', 2000, now(), now() + interval '1 month', now() + interval '2 months', 'again', null)),
  'recording the same payment twice adds nothing');
select pg_temp.check(
  (select count(*) from public.payments where workspace_id = '00000000-0000-4000-8000-0000000000b1') = 1,
  'still one payment');

select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000a1', 'billing-test-plan',
    'manual', 'UTR-1', null, 199900, 'INR', 2000, now(), now() + interval '1 month',
    now() + interval '2 months', 'x', null)$$,
  'PAYMENT_REFERENCE_USED', 'a reference of another workspace is refused');
select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000b1', 'billing-test-plan',
    'manual', '  ', null, 199900, 'INR', 2000, now(), now() + interval '1 month',
    now() + interval '2 months', 'x', null)$$,
  'PAYMENT_REFERENCE_REQUIRED', 'a payment needs a reference');
select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000b1', 'billing-test-plan',
    'manual', 'UTR-X', null, 199900, 'INR', 0, now(), now() + interval '1 month',
    now() + interval '2 months', 'x', null)$$,
  'INVALID_AMOUNT', 'a plan payment must add credits');
select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000b1', 'billing-test-plan',
    'manual', 'UTR-X', null, 199900, 'INR', 2000, now(), now(),
    now() + interval '2 months', 'x', null)$$,
  'INVALID_PERIOD', 'the month must end after it starts');
select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000b1', 'no-such-plan',
    'manual', 'UTR-X', null, 199900, 'INR', 2000, now(), now() + interval '1 month',
    now() + interval '2 months', 'x', null)$$,
  'PLAN_NOT_FOUND', 'an unknown plan is refused');
select pg_temp.check_error(
  $$select * from public.record_plan_payment('00000000-0000-4000-8000-0000000000ff', 'billing-test-plan',
    'manual', 'UTR-X', null, 199900, 'INR', 2000, now(), now() + interval '1 month',
    now() + interval '2 months', 'x', null)$$,
  'WORKSPACE_NOT_FOUND', 'an unknown workspace is refused');

-- renewing early: the next month follows the current one, still one plan
select public.record_plan_payment(
  '00000000-0000-4000-8000-0000000000b1', 'billing-test-plan', 'manual', 'UTR-2', null,
  199900, 'INR', 2000, now() + interval '1 month', now() + interval '2 months',
  now() + interval '3 months', 'Test plan, month 2', null);
select pg_temp.check(
  (select count(*) = 1 and max(current_period_end) = now() + interval '2 months'
   from public.subscriptions where workspace_id = '00000000-0000-4000-8000-0000000000b1'),
  'a renewal moves the same plan to the next month');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000b1') = 4100,
  'a renewal adds the next month''s credits');

-- ---------- 4. rollover: only what is left of month 1 expires, oldest first ----------

-- B spends 500: those came out of month 1's credits (they expire first)
select public.grant_credits('00000000-0000-4000-8000-0000000000b1', -500, 'grant', 'Test spend', null);
-- at month 1's expiry: 3,600 left, 2,100 of them are newer (month 2 + bonus) → 1,500 expire
select pg_temp.check(
  public.expire_credits('00000000-0000-4000-8000-0000000000b1', now() + interval '2 months 1 day') = 1500,
  'unused month-1 credits expire after the rollover month');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000b1') = 2100,
  'month 2 and the bonus stay');
select pg_temp.check(
  (select note from public.credit_ledger
   where workspace_id = '00000000-0000-4000-8000-0000000000b1' and type = 'expire') = 'Unused credits expired',
  'the expire row says unused credits expired');

-- ---------- 5. record_topup_payment ----------

select pg_temp.check(
  (select balance = 2600 and not already_recorded from public.record_topup_payment(
    '00000000-0000-4000-8000-0000000000b1', 'manual', 'UTR-3', 64900, 'INR', 500,
    now() + interval '12 months', '500 extra credits', null)),
  'a top-up adds its credits');
select pg_temp.check(
  (select already_recorded from public.record_topup_payment(
    '00000000-0000-4000-8000-0000000000b1', 'manual', 'UTR-3', 64900, 'INR', 500,
    now() + interval '12 months', 'again', null)),
  'the same top-up twice adds nothing');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000b1') = 2600,
  'still the same balance');
select pg_temp.check_error(
  $$select * from public.record_topup_payment('00000000-0000-4000-8000-0000000000b1', 'manual',
    'UTR-4', 64900, 'INR', 500, now() - interval '1 day', 'x', null)$$,
  'INVALID_PERIOD', 'top-up credits must expire in the future');
select pg_temp.check(
  exists (select 1 from public.expire_due_credits(now() + interval '13 months')
          where workspace_id = '00000000-0000-4000-8000-0000000000b1' and expired > 0),
  'the daily job expires every workspace''s due credits');

-- ---------- 6. cancelling and the daily plan check ----------

select pg_temp.check(
  (select cancel_at_period_end and status = 'active'
   from public.cancel_subscription('00000000-0000-4000-8000-0000000000b1', false, null)),
  'cancel keeps the plan until its month ends');
select pg_temp.check(
  exists (select 1 from public.close_ended_subscriptions(7, now() + interval '2 months 1 day')
          where workspace_id = '00000000-0000-4000-8000-0000000000b1' and status = 'canceled'),
  'a cancelled plan ends with its month');
select pg_temp.check_error(
  $$select * from public.cancel_subscription('00000000-0000-4000-8000-0000000000b1', true, null)$$,
  'NO_SUBSCRIPTION', 'nothing left to cancel');

-- A pays once and doesn't renew: payment due after the month, ended after the grace days
select public.record_plan_payment(
  '00000000-0000-4000-8000-0000000000a1', 'billing-test-plan', 'manual', 'UTR-A1', null,
  199900, 'INR', 2000, now(), now() + interval '1 month', now() + interval '2 months', 'A month 1', null);
select pg_temp.check(
  exists (select 1 from public.close_ended_subscriptions(7, now() + interval '1 month 1 day')
          where workspace_id = '00000000-0000-4000-8000-0000000000a1' and status = 'past_due'),
  'an unrenewed plan becomes "payment due"');
select pg_temp.check(
  not exists (select 1 from public.close_ended_subscriptions(7, now() + interval '1 month 3 days')
              where workspace_id = '00000000-0000-4000-8000-0000000000a1'),
  'it stays "payment due" during the grace days');
select pg_temp.check(
  exists (select 1 from public.close_ended_subscriptions(7, now() + interval '1 month 8 days')
          where workspace_id = '00000000-0000-4000-8000-0000000000a1' and status = 'expired'),
  'after the grace days it ends');
select pg_temp.check(public.get_balance('00000000-0000-4000-8000-0000000000a1') = 2000,
  'its credits stay until their own expiry');

-- ---------- 7. only the server may call these ----------

select pg_temp.check(
  not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('expire_credits', 'expire_due_credits', 'record_plan_payment',
                        'record_topup_payment', 'cancel_subscription', 'close_ended_subscriptions')
      and (has_function_privilege('anon', p.oid, 'execute')
           or has_function_privilege('authenticated', p.oid, 'execute'))),
  'users cannot run the billing functions');
select pg_temp.check(
  not has_table_privilege('authenticated', 'public.credit_lot_expiries', 'select'),
  'users cannot read credit_lot_expiries');

select n as all_billing_tests_passed from test_count;

rollback;
