-- Tests for emails (supabase/migrations/20261219170000_emails.sql): email preferences (RLS),
-- the outbox (one row per key, claim / finish / retry) and the monthly numbers.
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK, so no test data is
-- left behind. The first failing check stops the script with "TEST FAILED: <what>".
-- On success the last result is: all_email_tests_passed = <number of checks>.

begin;

-- ---------- tiny test helpers (temporary, gone after the transaction) ----------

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

-- ---------- test data: users e1 and e2, workspace W ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e1', 'email-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e2', 'email-test-2@example.com', '{}');

insert into public.workspaces (id, name, slug, created_by)
  values ('00000000-0000-4000-8000-0000000000f1', 'Email Test', 'email-test', '00000000-0000-4000-8000-0000000000e1');

-- ---------- 1. email_preferences: people see and change only their own ----------

insert into public.email_preferences (user_id, monthly_summary)
  values ('00000000-0000-4000-8000-0000000000e2', false);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e1","role":"authenticated"}', true);

insert into public.email_preferences (user_id, credit_alerts)
  values ('00000000-0000-4000-8000-0000000000e1', false);
select pg_temp.check(
  (select count(*) from public.email_preferences) = 1,
  'a person sees only their own preferences');
update public.email_preferences set ad_updates = false
  where user_id = '00000000-0000-4000-8000-0000000000e2';
select pg_temp.check_error(
  $$insert into public.email_preferences (user_id) values ('00000000-0000-4000-8000-0000000000e2')$$,
  '%row-level security%', 'nobody adds preferences for someone else');
select pg_temp.check_error(
  $$update public.email_preferences set user_id = '00000000-0000-4000-8000-0000000000e2'$$,
  '%permission denied%', 'the person of a row can''t be changed');
select pg_temp.check_error(
  $$select count(*) from public.email_outbox$$,
  '%permission denied%', 'users can''t read the outbox (it holds email addresses)');
reset role;

select pg_temp.check(
  (select ad_updates from public.email_preferences where user_id = '00000000-0000-4000-8000-0000000000e2'),
  'someone else''s switches stay as they were');
select pg_temp.check(
  (select ad_updates and not credit_alerts and monthly_summary from public.email_preferences
   where user_id = '00000000-0000-4000-8000-0000000000e1'),
  'new switches start on, except the one turned off');

-- ---------- 2. the outbox: one row per key ----------

insert into public.email_outbox (id, dedupe_key, template, to_email, user_id, workspace_id)
  values ('00000000-0000-4000-8000-0000000001a1', 'test:welcome', 'welcome',
          'email-test-1@example.com', '00000000-0000-4000-8000-0000000000e1',
          '00000000-0000-4000-8000-0000000000f1');

select pg_temp.check_error(
  $$insert into public.email_outbox (dedupe_key, template, to_email)
    values ('test:welcome', 'welcome', 'x@example.com')$$,
  '%email_outbox_dedupe_key_key%', 'the same key can''t be queued twice');
select pg_temp.check_error(
  $$insert into public.email_outbox (dedupe_key, template, to_email)
    values ('test:bad', 'Bad Name!', 'x@example.com')$$,
  '%email_outbox_template_check%', 'template names are checked');

-- ---------- 3. claim_email / finish_email / due_emails ----------

select pg_temp.check(
  exists (select 1 from public.due_emails(50, 5) where id = '00000000-0000-4000-8000-0000000001a1'),
  'a new email is due');
select pg_temp.check(
  (select attempts = 1 and status = 'sending'
   from public.claim_email('00000000-0000-4000-8000-0000000001a1', 5)),
  'claiming marks it "sending" and counts the try');
select pg_temp.check(
  not exists (select 1 from public.claim_email('00000000-0000-4000-8000-0000000001a1', 5)),
  'a second sender can''t claim it');
select pg_temp.check(
  not exists (select 1 from public.due_emails(50, 5) where id = '00000000-0000-4000-8000-0000000001a1'),
  'an email being sent isn''t due');

select public.finish_email('00000000-0000-4000-8000-0000000001a1', 'failed', null, 'HTTP 500');
select pg_temp.check(
  (select status = 'failed' and last_error = 'HTTP 500' and send_after > now()
   from public.email_outbox where id = '00000000-0000-4000-8000-0000000001a1'),
  'a failure is saved and waits before the next try');
select pg_temp.check(
  not exists (select 1 from public.claim_email('00000000-0000-4000-8000-0000000001a1', 5)),
  'it can''t be tried again before its time');

-- its time has come
update public.email_outbox set send_after = now() - interval '1 minute'
  where id = '00000000-0000-4000-8000-0000000001a1';
select pg_temp.check(
  exists (select 1 from public.due_emails(50, 5) where id = '00000000-0000-4000-8000-0000000001a1'),
  'a failed email is due again later');
select pg_temp.check(
  not exists (select 1 from public.claim_email('00000000-0000-4000-8000-0000000001a1', 1)),
  'no more tries than allowed');
select pg_temp.check(
  (select attempts = 2 from public.claim_email('00000000-0000-4000-8000-0000000001a1', 5)),
  'the retry is claimed');
select public.finish_email('00000000-0000-4000-8000-0000000001a1', 'sent', 'msg-1', null);
select pg_temp.check(
  (select status = 'sent' and provider_message_id = 'msg-1' and sent_at is not null and last_error is null
   from public.email_outbox where id = '00000000-0000-4000-8000-0000000001a1'),
  'a sent email keeps Resend''s id');
select pg_temp.check(
  not exists (select 1 from public.claim_email('00000000-0000-4000-8000-0000000001a1', 5)),
  'a sent email is never sent again');
select public.finish_email('00000000-0000-4000-8000-0000000001a1', 'failed', null, 'late');
select pg_temp.check(
  (select status = 'sent' from public.email_outbox where id = '00000000-0000-4000-8000-0000000001a1'),
  'a late "failed" doesn''t change a sent email');
select pg_temp.check_error(
  $$select public.finish_email('00000000-0000-4000-8000-0000000001a1', 'pending', null, null)$$,
  'INVALID_STATUS', 'an email ends only as sent, failed or skipped');

-- a sender that died: "sending" for 15 minutes can be claimed again
insert into public.email_outbox (id, dedupe_key, template, to_email, status, attempts)
  values ('00000000-0000-4000-8000-0000000001a2', 'test:stuck', 'welcome', 'x@example.com', 'sending', 1);
select pg_temp.check(
  not exists (select 1 from public.claim_email('00000000-0000-4000-8000-0000000001a2', 5)),
  'an email being sent right now isn''t taken');
alter table public.email_outbox disable trigger email_outbox_updated_at;
update public.email_outbox set updated_at = now() - interval '20 minutes'
  where id = '00000000-0000-4000-8000-0000000001a2';
alter table public.email_outbox enable trigger email_outbox_updated_at;
select pg_temp.check(
  (select attempts = 2 from public.claim_email('00000000-0000-4000-8000-0000000001a2', 5)),
  'an email stuck in "sending" is taken again');

-- ---------- 4. email_monthly_usage ----------

insert into public.credit_ledger (workspace_id, amount, type, note)
  values ('00000000-0000-4000-8000-0000000000f1', 600, 'trial', 'Free trial');
insert into public.jobs (id, workspace_id, kind, model_id, provider)
select '00000000-0000-4000-8000-0000000001b1', '00000000-0000-4000-8000-0000000000f1', 'avatar', m.id, 'fal'
from public.models m where m.slug = 'flashtalk';
insert into public.jobs (id, workspace_id, kind, model_id, provider)
select '00000000-0000-4000-8000-0000000001b2', '00000000-0000-4000-8000-0000000000f1', 'avatar', m.id, 'fal'
from public.models m where m.slug = 'flashtalk';
select public.reserve_credits('00000000-0000-4000-8000-0000000000f1', 200, '00000000-0000-4000-8000-0000000001b1');
select public.reserve_credits('00000000-0000-4000-8000-0000000000f1', 200, '00000000-0000-4000-8000-0000000001b2');
select public.refund_credits('00000000-0000-4000-8000-0000000001b2', 'failed');

select pg_temp.check(
  (select credits_used = 200 and credits_added = 600 and balance = 400
   from public.email_monthly_usage(now() - interval '1 day', now() + interval '1 day')
   where workspace_id = '00000000-0000-4000-8000-0000000000f1'),
  'credits used = held minus refunded; added and balance are right');
select pg_temp.check(
  not exists (select 1 from public.email_monthly_usage(now() - interval '60 days', now() - interval '30 days')
              where workspace_id = '00000000-0000-4000-8000-0000000000f1'),
  'workspaces with nothing that month are left out');

-- ---------- 5. only the server may call these ----------

select pg_temp.check(
  not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('claim_email', 'finish_email', 'due_emails', 'email_monthly_usage')
      and (has_function_privilege('anon', p.oid, 'execute')
           or has_function_privilege('authenticated', p.oid, 'execute'))),
  'users cannot run the email functions');

select n as all_email_tests_passed from test_count;

rollback;
