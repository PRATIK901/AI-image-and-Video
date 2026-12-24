-- Tests for account deletion (supabase/migrations/20261224153230_account_deletion.sql):
-- delete_account() refuses while something is being made and when other members would lose
-- their workspace, deletes a free workspace with everything in it, closes a paid one (payments
-- kept), and the sign-in delete (auth.users) then removes the person's own rows even though
-- credit_ledger / declarations / audit_log are append-only (cascades are allowed through).
--
-- Run:  npm run db:test   (runs this file on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK. The first failing check
-- stops the script with "TEST FAILED: <what>". On success the last result is:
-- all_account_deletion_tests_passed = <number of checks>.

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

-- ---------- test data ----------
-- A (…d1) owns free workspace …a1, full of things. B (…d2) owns paid workspace …a2.
-- C (…d3) owns workspace …a3 that D (…d4) is also a member of.

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000007d1', 'delete-test-a@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000007d2', 'delete-test-b@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000007d3', 'delete-test-c@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000007d4', 'delete-test-d@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000007a1', 'Delete Test A', 'delete-test-a', '00000000-0000-4000-8000-0000000007d1'),
  ('00000000-0000-4000-8000-0000000007a2', 'Delete Test B', 'delete-test-b', '00000000-0000-4000-8000-0000000007d2'),
  ('00000000-0000-4000-8000-0000000007a3', 'Delete Test C', 'delete-test-c', '00000000-0000-4000-8000-0000000007d3');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('00000000-0000-4000-8000-0000000007a3', '00000000-0000-4000-8000-0000000007d4', 'member');

insert into public.models (id, slug, name, provider, endpoint_id, type, cost_usd_per_unit, unit, credits, enabled)
  values ('00000000-0000-4000-8000-000000000791', 'delete-test-model', 'Delete test', 'fal',
          'fal-ai/delete-test', 'image', 0.01, 'image', 10, false);

-- A: product, kit, a started ad with a version, a finished job with its credits, a queued
-- render task, a studio image, feedback, a declaration, an audit row, a trial claim
insert into public.products (id, workspace_id, name) values
  ('00000000-0000-4000-8000-000000000711', '00000000-0000-4000-8000-0000000007a1', 'Glow Serum');
insert into public.brand_kits (workspace_id, name, is_default) values
  ('00000000-0000-4000-8000-0000000007a1', 'Glow', true);
insert into public.ad_projects (id, workspace_id, name, status, product_id) values
  ('00000000-0000-4000-8000-000000000714', '00000000-0000-4000-8000-0000000007a1', 'Serum ad', 'active',
   '00000000-0000-4000-8000-000000000711');
insert into public.ad_variants (id, workspace_id, project_id, kind, status, script) values
  ('00000000-0000-4000-8000-000000000716', '00000000-0000-4000-8000-0000000007a1',
   '00000000-0000-4000-8000-000000000714', 'original', 'ready', 'Light hai.');
insert into public.jobs (id, workspace_id, kind, model_id, provider, status, ad_project_id, input) values
  ('00000000-0000-4000-8000-000000000717', '00000000-0000-4000-8000-0000000007a1', 'image',
   '00000000-0000-4000-8000-000000000791', 'fal', 'succeeded', '00000000-0000-4000-8000-000000000714',
   '{"prompt": "Glow serum on a marble table"}');
insert into public.credit_ledger (workspace_id, amount, type, note) values
  ('00000000-0000-4000-8000-0000000007a1', 600, 'trial', 'Free trial');
select public.reserve_credits('00000000-0000-4000-8000-0000000007a1', 200, '00000000-0000-4000-8000-000000000717');
select public.commit_credits('00000000-0000-4000-8000-000000000717');
insert into public.render_tasks (id, workspace_id, ad_project_id, ad_variant_id, format) values
  ('00000000-0000-4000-8000-000000000718', '00000000-0000-4000-8000-0000000007a1',
   '00000000-0000-4000-8000-000000000714', '00000000-0000-4000-8000-000000000716', '9:16');
insert into public.studio_images (workspace_id, kind, preset) values
  ('00000000-0000-4000-8000-0000000007a1', 'scene', 'studio-white');
insert into public.feedback (workspace_id, user_id, message) values
  ('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007d1', 'Love it');
insert into public.declarations (user_id, kind, version) values
  ('00000000-0000-4000-8000-0000000007d1', 'ai_content', '2026-12-17');
insert into public.audit_log (workspace_id, actor_id, action) values
  ('00000000-0000-4000-8000-0000000007a1', '00000000-0000-4000-8000-0000000007d1', 'delete_test.happened');
insert into public.trial_claims (workspace_id, email_hash) values
  ('00000000-0000-4000-8000-0000000007a1', repeat('cd', 32));

-- B: a paid plan (payment + subscription + its credits) and some content
insert into public.plans (id, name, credits_per_period, price_inr_paise, price_usd_cents)
  values ('delete-test-plan', 'Test plan', 2000, 199900, 2900);
select public.record_plan_payment(
  '00000000-0000-4000-8000-0000000007a2', 'delete-test-plan', 'manual', 'DELETE-TEST-UTR', null,
  199900, 'INR', 2000, now() - interval '1 day', now() + interval '1 month', now() + interval '2 months',
  'Test plan, month 1', null);
insert into public.products (workspace_id, name) values
  ('00000000-0000-4000-8000-0000000007a2', 'Paid product');
insert into public.jobs (id, workspace_id, kind, model_id, provider, status, input, output) values
  ('00000000-0000-4000-8000-000000000727', '00000000-0000-4000-8000-0000000007a2', 'image',
   '00000000-0000-4000-8000-000000000791', 'fal', 'succeeded', '{"prompt": "Paid prompt"}',
   '{"files": [{"key": "workspaces/x/jobs/y/1.png"}]}');

-- ---------- 1. only the server may call it ----------

set local role authenticated;
select pg_temp.check_error($$select * from public.delete_account('00000000-0000-4000-8000-0000000007d1')$$,
  'permission denied', 'signed-in users can''t call delete_account');
reset role;

-- ---------- 2. refusals: nothing changes ----------

select pg_temp.check_error($$select * from public.delete_account('00000000-0000-4000-8000-0000000007d1')$$,
  'BUSY', 'refused while a render task is queued');
select pg_temp.check((select count(*) from public.products where workspace_id = '00000000-0000-4000-8000-0000000007a1') = 1,
  'a refused delete changed nothing');
update public.render_tasks set status = 'succeeded' where id = '00000000-0000-4000-8000-000000000718';

select pg_temp.check_error($$select * from public.delete_account('00000000-0000-4000-8000-0000000007d3')$$,
  'OTHER_MEMBERS', 'refused when the owner''s workspace has other members');

-- ---------- 3. a free workspace is deleted with everything in it ----------

create temporary table result_a as
  select * from public.delete_account('00000000-0000-4000-8000-0000000007d1');
select pg_temp.check((select count(*) = 1 and bool_and(not closed)
  and bool_and(workspace_id = '00000000-0000-4000-8000-0000000007a1') from result_a),
  'A''s workspace is reported deleted (not closed)');
select pg_temp.check(not exists (select 1 from public.workspaces where id = '00000000-0000-4000-8000-0000000007a1'),
  'A''s workspace is gone');
select pg_temp.check(
  not exists (select 1 from public.products where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.ad_projects where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.ad_variants where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.jobs where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.credit_ledger where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.studio_images where workspace_id = '00000000-0000-4000-8000-0000000007a1')
  and not exists (select 1 from public.feedback where workspace_id = '00000000-0000-4000-8000-0000000007a1'),
  'its ads, products, jobs, credits, studio images and feedback are gone');
select pg_temp.check((select workspace_id is null from public.trial_claims where email_hash = repeat('cd', 32)),
  'the trial claim stays (no second free trial), without the workspace');
select pg_temp.check((select details ->> 'by' = 'self' and (details ->> 'workspaces_deleted')::int = 1
  from public.audit_log where action = 'account.deleted' and target_id = '00000000-0000-4000-8000-0000000007d1'),
  'the deletion is logged without personal details');

-- then the sign-in goes (the server does this through the Supabase Admin API)
delete from auth.users where id = '00000000-0000-4000-8000-0000000007d1';
select pg_temp.check(
  not exists (select 1 from public.profiles where id = '00000000-0000-4000-8000-0000000007d1')
  and not exists (select 1 from public.declarations where user_id = '00000000-0000-4000-8000-0000000007d1'),
  'the profile and declarations go with the sign-in (append-only allows the cascade)');
select pg_temp.check((select actor_id is null from public.audit_log where action = 'delete_test.happened'),
  'audit rows stay, without the person');

-- ---------- 4. a paid workspace is closed: payments stay, content goes ----------

create temporary table result_b as
  select * from public.delete_account('00000000-0000-4000-8000-0000000007d2');
select pg_temp.check((select count(*) = 1 and bool_and(closed) from result_b),
  'B''s paid workspace is reported closed');
select pg_temp.check((select closed_at is not null from public.workspaces where id = '00000000-0000-4000-8000-0000000007a2'),
  'B''s workspace stays, marked closed');
select pg_temp.check((select count(*) from public.payments where workspace_id = '00000000-0000-4000-8000-0000000007a2') = 1,
  'its payment record is kept');
select pg_temp.check((select status = 'canceled' from public.subscriptions where workspace_id = '00000000-0000-4000-8000-0000000007a2'),
  'its plan is cancelled');
select pg_temp.check(
  not exists (select 1 from public.products where workspace_id = '00000000-0000-4000-8000-0000000007a2')
  and not exists (select 1 from public.workspace_members where workspace_id = '00000000-0000-4000-8000-0000000007a2'),
  'its products and members are gone');
select pg_temp.check((select input = '{}'::jsonb and output is null from public.jobs
  where id = '00000000-0000-4000-8000-000000000727'),
  'its jobs stay for the cost history, without what was asked or made');
delete from auth.users where id = '00000000-0000-4000-8000-0000000007d2';
select pg_temp.check((select count(*) from public.payments where workspace_id = '00000000-0000-4000-8000-0000000007a2') = 1,
  'the payment record outlives the sign-in');

-- ---------- 5. a member (not owner) of a shared workspace: only they go ----------

create temporary table result_d as
  select * from public.delete_account('00000000-0000-4000-8000-0000000007d4');
select pg_temp.check((select count(*) from result_d) = 0
  and exists (select 1 from public.workspaces where id = '00000000-0000-4000-8000-0000000007a3'),
  'a member''s delete leaves the owner''s workspace alone');

select n as all_account_deletion_tests_passed from test_count;

rollback;
