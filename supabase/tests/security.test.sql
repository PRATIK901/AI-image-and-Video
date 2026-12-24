-- Security tests (Prompt 46): a signed-in user of workspace B tries to read and change
-- workspace A's data straight through the database API (what anyone with a session can do),
-- and A's own member tries the doors the app never uses (supabase/migrations/
-- 20261224055255_security_hardening.sql).
--
-- Run:  npm run db:test   (or: npx supabase db query --linked -f supabase/tests/security.test.sql)
-- Everything happens inside one transaction that ends with ROLLBACK, so no test data is
-- left behind. The first failing check stops the script with "TEST FAILED: <what>".
-- On success the last result is: all_security_tests_passed = <number of checks>.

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

-- act as a signed-in user (null = back to the database owner)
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

-- ---------- test data: workspace A full of things, workspace B empty ----------
-- A = ...a9 (owner ...d9), B = ...b9 (owner ...e9)

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d9', 'security-test-a@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000e9', 'security-test-b@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a9', 'Security Test A', 'security-test-a', '00000000-0000-4000-8000-0000000000d9'),
  ('00000000-0000-4000-8000-0000000000b9', 'Security Test B', 'security-test-b', '00000000-0000-4000-8000-0000000000e9');

insert into public.models (id, slug, name, provider, endpoint_id, type, cost_usd_per_unit, unit, credits, enabled)
  values ('00000000-0000-4000-8000-000000000901', 'security-test-model', 'Security test', 'fal',
          'fal-ai/security-test', 'image', 0.01, 'image', 10, false);

insert into public.products (id, workspace_id, name) values
  ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-0000000000a9', 'Glow Serum');
insert into public.product_images (id, workspace_id, product_id, storage_key, source) values
  ('00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-000000000911',
   'workspaces/00000000-0000-4000-8000-0000000000a9/products/1.jpg', 'upload');
insert into public.brand_kits (id, workspace_id, name, is_default, cta_text) values
  ('00000000-0000-4000-8000-000000000913', '00000000-0000-4000-8000-0000000000a9', 'Glow', true, 'Shop now');
-- a started ad (with its product and kit) and a draft
insert into public.ad_projects (id, workspace_id, name, status, product_id, brand_kit_id, settings) values
  ('00000000-0000-4000-8000-000000000914', '00000000-0000-4000-8000-0000000000a9', 'Serum ad', 'active',
   '00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000913', '{"endCardText":"Shop now"}'),
  ('00000000-0000-4000-8000-000000000915', '00000000-0000-4000-8000-0000000000a9', 'Draft', 'draft', null, null, '{}');
insert into public.ad_variants (id, workspace_id, project_id, kind, status, script) values
  ('00000000-0000-4000-8000-000000000916', '00000000-0000-4000-8000-0000000000a9',
   '00000000-0000-4000-8000-000000000914', 'original', 'ready', 'Light hai.');
insert into public.jobs (workspace_id, kind, model_id, provider, status, ad_project_id) values
  ('00000000-0000-4000-8000-0000000000a9', 'image', '00000000-0000-4000-8000-000000000901', 'fal', 'succeeded',
   '00000000-0000-4000-8000-000000000914');
insert into public.render_tasks (workspace_id, ad_project_id, ad_variant_id, format) values
  ('00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-000000000914',
   '00000000-0000-4000-8000-000000000916', '9:16');
insert into public.credit_ledger (workspace_id, amount, type, note) values
  ('00000000-0000-4000-8000-0000000000a9', 2000, 'grant', 'Security test');
insert into public.studio_images (workspace_id, kind, preset) values ('00000000-0000-4000-8000-0000000000a9', 'scene', 'studio-white');
insert into public.payments (workspace_id, provider, amount_minor, currency) values
  ('00000000-0000-4000-8000-0000000000a9', 'manual', 199900, 'INR');
insert into public.audit_log (workspace_id, action) values ('00000000-0000-4000-8000-0000000000a9', 'security.test');
insert into public.email_outbox (workspace_id, dedupe_key, template, to_email) values
  ('00000000-0000-4000-8000-0000000000a9', 'security-test', 'welcome', 'security-test-a@example.com');
insert into public.reports (workspace_id, reason, reporter_email) values ('00000000-0000-4000-8000-0000000000a9', 'other', 'visitor@example.com');
insert into public.trial_claims (workspace_id, email_hash) values ('00000000-0000-4000-8000-0000000000a9', repeat('ab', 32));
-- beta program (Prompt 48)
insert into public.feedback (workspace_id, message) values ('00000000-0000-4000-8000-0000000000a9', 'Security test');
insert into public.invite_codes (id, code, credits, max_uses) values
  ('00000000-0000-4000-8000-000000000917', 'SECURITY-TEST', 10, 5);
insert into public.credit_ledger (id, workspace_id, amount, type, note) values
  ('00000000-0000-4000-8000-000000000918', '00000000-0000-4000-8000-0000000000a9', 10, 'bonus', 'Invite code SECURITY-TEST');
insert into public.invite_redemptions (invite_code_id, workspace_id, ledger_id) values
  ('00000000-0000-4000-8000-000000000917', '00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-000000000918');
insert into public.referral_codes (workspace_id, code) values ('00000000-0000-4000-8000-0000000000a9', 'sectest01');
insert into public.referrals (referrer_workspace_id, referred_workspace_id) values
  ('00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-0000000000b9');
-- contact form (no workspace: visitors)
insert into public.contact_messages (name, email, topic, message) values
  ('Security Test', 'visitor@example.com', 'Something else', 'Security test message');

-- ---------- 1. B can't read any of A's rows, in any table that has a workspace ----------
-- Every table with a workspace_id is checked, also tables added later.

do $$
declare
  t text;
  n bigint;
begin
  for t in
    select c.table_name from information_schema.columns c
    join information_schema.tables tb using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'workspace_id' and tb.table_type = 'BASE TABLE'
    order by 1
  loop
    perform pg_temp.act_as('00000000-0000-4000-8000-0000000000e9');
    begin
      execute format('select count(*) from public.%I where workspace_id = %L', t,
        '00000000-0000-4000-8000-0000000000a9') into n;
    exception when insufficient_privilege then
      n := 0; -- the table (or column) isn't readable by users at all
    end;
    perform pg_temp.act_as(null);
    perform pg_temp.check(n = 0, format('workspace B can read %s row(s) of workspace A in %s', n, t));
  end loop;
end;
$$;

-- tables keyed by person or by workspace id
select pg_temp.act_as('00000000-0000-4000-8000-0000000000e9');
select pg_temp.check((select count(*) from public.workspaces where id = '00000000-0000-4000-8000-0000000000a9') = 0,
  'B can''t see workspace A');
select pg_temp.check((select count(*) from public.profiles where id = '00000000-0000-4000-8000-0000000000d9') = 0,
  'B can''t see A''s profile');
select pg_temp.check((select count(*) from public.workspace_credit_balance
  where workspace_id = '00000000-0000-4000-8000-0000000000a9') = 0, 'B can''t see A''s credit balance');
-- beta tables without a workspace_id column: server only
select pg_temp.check_error($$select count(*) from public.invite_codes$$, 'permission denied', 'users can''t read invite codes');
select pg_temp.check_error($$select count(*) from public.referrals$$, 'permission denied', 'users can''t read referrals');
select pg_temp.check_error($$select count(*) from public.contact_messages$$, 'permission denied',
  'users can''t read contact messages');
select pg_temp.check_error($$insert into public.contact_messages (name, email, topic, message)
  values ('x', 'x@example.com', 'Something else', 'x')$$, 'permission denied',
  'users can''t write contact messages');
select pg_temp.check((select count(*) from public.workspaces where id = '00000000-0000-4000-8000-0000000000b9') = 1,
  'B still sees its own workspace (the checks above aren''t empty by accident)');
select pg_temp.act_as(null);

-- and A's own member does see them (so the checks above test something)
select pg_temp.act_as('00000000-0000-4000-8000-0000000000d9');
select pg_temp.check((select count(*) from public.products where workspace_id = '00000000-0000-4000-8000-0000000000a9') = 1
  and (select count(*) from public.ad_variants where workspace_id = '00000000-0000-4000-8000-0000000000a9') = 1,
  'A''s member sees A''s products and ads');
select pg_temp.act_as(null);

-- visitors (not signed in) can't read or write contact messages either
set local role anon;
select pg_temp.check_error($$select count(*) from public.contact_messages$$, 'permission denied',
  'visitors can''t read contact messages');
select pg_temp.check_error($$insert into public.contact_messages (name, email, topic, message)
  values ('x', 'x@example.com', 'Something else', 'x')$$, 'permission denied',
  'visitors can''t write contact messages');
reset role;

-- ---------- 2. B can't change or join workspace A ----------

select pg_temp.act_as('00000000-0000-4000-8000-0000000000e9');
select pg_temp.check_error($$insert into public.workspace_members (workspace_id, user_id, role)
  values ('00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-0000000000e9', 'owner')$$,
  'row-level security', 'B can''t add itself to workspace A');
select pg_temp.check_error($$update public.profiles set default_workspace_id = '00000000-0000-4000-8000-0000000000a9'
  where id = '00000000-0000-4000-8000-0000000000e9'$$,
  'row-level security', 'B can''t make workspace A its default');
select pg_temp.check_error($$insert into public.products (workspace_id, name)
  values ('00000000-0000-4000-8000-0000000000a9', 'Sneaky')$$,
  'row-level security', 'B can''t add products to workspace A');
update public.products set name = 'Hacked' where id = '00000000-0000-4000-8000-000000000911';
update public.brand_kits set cta_text = 'Hacked' where id = '00000000-0000-4000-8000-000000000913';
update public.ad_projects set name = 'Hacked' where id = '00000000-0000-4000-8000-000000000914';
update public.workspaces set name = 'Hacked' where id = '00000000-0000-4000-8000-0000000000a9';
delete from public.product_images where id = '00000000-0000-4000-8000-000000000912';
delete from public.ad_projects where workspace_id = '00000000-0000-4000-8000-0000000000a9';
do $$ begin -- an error, or nothing happens (checked below)
  perform public.save_product_images('00000000-0000-4000-8000-000000000911', '{}');
exception when others then null;
end $$;
select pg_temp.act_as(null);

select pg_temp.check(
  (select name from public.products where id = '00000000-0000-4000-8000-000000000911') = 'Glow Serum'
  and (select cta_text from public.brand_kits where id = '00000000-0000-4000-8000-000000000913') = 'Shop now'
  and (select name from public.ad_projects where id = '00000000-0000-4000-8000-000000000914') = 'Serum ad'
  and (select name from public.workspaces where id = '00000000-0000-4000-8000-0000000000a9') = 'Security Test A'
  and (select count(*) from public.product_images where id = '00000000-0000-4000-8000-000000000912') = 1
  and (select count(*) from public.ad_projects where workspace_id = '00000000-0000-4000-8000-0000000000a9') = 2,
  'B''s updates and deletes don''t touch workspace A');

-- ---------- 3. A's own member can't take the doors the app never uses ----------

select pg_temp.act_as('00000000-0000-4000-8000-0000000000d9');

-- versions are written only by the server (moderated scripts, prices)
select pg_temp.check_error($$update public.ad_variants set script = 'Cures acne in 3 days.', tier = 'premium'
  where id = '00000000-0000-4000-8000-000000000916'$$,
  'permission denied', 'members can''t edit a version''s script or tier');
select pg_temp.check_error($$insert into public.ad_variants (workspace_id, project_id)
  values ('00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-000000000914')$$,
  'permission denied', 'members can''t add versions');

-- reports go through file_ad_report() (limits)
select pg_temp.check_error($$insert into public.reports (reporter_id, workspace_id, reason)
  values ('00000000-0000-4000-8000-0000000000d9', '00000000-0000-4000-8000-0000000000a9', 'other')$$,
  'permission denied', 'reports can''t be inserted directly');

-- a started ad: only rename and share
select pg_temp.check_error($$update public.ad_projects set settings = '{"endCardText":"Cures acne"}'
  where id = '00000000-0000-4000-8000-000000000914'$$,
  'can only be renamed or shared', 'members can''t change a started ad''s settings');
select pg_temp.check_error($$update public.ad_projects set status = 'draft'
  where id = '00000000-0000-4000-8000-000000000914'$$,
  'Only the server', 'members can''t change a started ad''s status');
select pg_temp.check_error($$update public.ad_projects set status = 'active'
  where id = '00000000-0000-4000-8000-000000000915'$$,
  'Only the server', 'members can''t start a draft themselves');
select pg_temp.check_error($$insert into public.ad_projects (workspace_id, name, status)
  values ('00000000-0000-4000-8000-0000000000a9', 'Fake', 'active')$$,
  'start as drafts', 'members can''t add a started ad');
select pg_temp.check_error($$delete from public.ad_projects where id = '00000000-0000-4000-8000-000000000914'$$,
  'deleted by the server', 'members can''t delete a started ad directly');
update public.ad_projects set name = 'Serum ad v2', share_id = 'AbCdEfGhIjKlMnOpQrStUv'
  where id = '00000000-0000-4000-8000-000000000914';
update public.ad_projects set settings = '{"step":3}' where id = '00000000-0000-4000-8000-000000000915';

-- file names must stay in the workspace's own folder
select pg_temp.check_error($$insert into public.product_images (workspace_id, product_id, storage_key, source)
  values ('00000000-0000-4000-8000-0000000000a9', '00000000-0000-4000-8000-000000000911',
          'workspaces/00000000-0000-4000-8000-0000000000b9/renders/x/9x16.mp4', 'upload')$$,
  'product_images_key_in_workspace', 'a photo can''t point at another workspace''s file');
select pg_temp.check_error($$update public.product_images
  set storage_key = 'workspaces/00000000-0000-4000-8000-0000000000a9/../00000000-0000-4000-8000-0000000000b9/x.mp4'
  where id = '00000000-0000-4000-8000-000000000912'$$,
  'product_images_key_in_workspace', 'a photo''s file name can''t climb out of its folder');
select pg_temp.check_error($$update public.brand_kits set logo_key = 'presenters/aanya.png'
  where id = '00000000-0000-4000-8000-000000000913'$$,
  'brand_kits_logo_keys_in_workspace', 'a logo can''t point outside the workspace');
update public.brand_kits set logo_key = 'workspaces/00000000-0000-4000-8000-0000000000a9/logos/a.png'
  where id = '00000000-0000-4000-8000-000000000913';

-- deleting a kit / product still clears it from started ads (done by the database itself)
delete from public.brand_kits where id = '00000000-0000-4000-8000-000000000913';
delete from public.ad_projects where id = '00000000-0000-4000-8000-000000000915';
select pg_temp.act_as(null);

select pg_temp.check(
  (select name = 'Serum ad v2' and share_id = 'AbCdEfGhIjKlMnOpQrStUv' and brand_kit_id is null
     and settings->>'endCardText' = 'Shop now'
   from public.ad_projects where id = '00000000-0000-4000-8000-000000000914'),
  'members can still rename and share a started ad, and delete kits it used');
select pg_temp.check((select count(*) from public.ad_projects where id = '00000000-0000-4000-8000-000000000915') = 0,
  'members can still edit and delete drafts');

-- the server (service role) still does everything
set local role service_role;
update public.ad_projects set status = 'archived', settings = '{}' where id = '00000000-0000-4000-8000-000000000914';
update public.ad_variants set script = 'New words.' where id = '00000000-0000-4000-8000-000000000916';
reset role;
select pg_temp.check((select status = 'archived' from public.ad_projects where id = '00000000-0000-4000-8000-000000000914')
  and (select script = 'New words.' from public.ad_variants where id = '00000000-0000-4000-8000-000000000916'),
  'the server can still change started ads and versions');

select n as all_security_tests_passed from test_count;

rollback;
