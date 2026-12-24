-- Tests for the brand kit editor (supabase/migrations/20261218051455_brand_kit_editor.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_brand_kit_tests_passed = <number of checks>.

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
  ('00000000-0000-4000-8000-0000000000d1', 'kit-test-1@example.com', '{}'),
  ('00000000-0000-4000-8000-0000000000d2', 'kit-test-2@example.com', '{}');
insert into public.workspaces (id, name, slug, created_by) values
  ('00000000-0000-4000-8000-0000000000a2', 'Kit Test A', 'kit-test-a', '00000000-0000-4000-8000-0000000000d1'),
  ('00000000-0000-4000-8000-0000000000b2', 'Kit Test B', 'kit-test-b', '00000000-0000-4000-8000-0000000000d2');

-- kit 1 (default) and kit 2 in A, kit 3 (default) in B
insert into public.brand_kits (id, workspace_id, name, is_default) values
  ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-0000000000a2', 'Glow', true),
  ('00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-0000000000a2', 'Chai Co', false),
  ('00000000-0000-4000-8000-000000000073', '00000000-0000-4000-8000-0000000000b2', 'Other', true);

-- ---------- 1. the new columns accept good values and refuse bad ones ----------

update public.brand_kits set
  logo_dark_key = 'workspaces/00000000-0000-4000-8000-0000000000a2/logos/dark.png', accent_color = '#FF5A1F', cta_text = 'Order on WhatsApp',
  end_card_style = 'gradient', instagram_handle = 'glow.labs_in', tone_of_voice = 'desi',
  font = 'baloo-2', website_url = 'https://glowlabs.in/shop'
  where id = '00000000-0000-4000-8000-000000000071';
select pg_temp.check((select cta_text from public.brand_kits where id = '00000000-0000-4000-8000-000000000071') = 'Order on WhatsApp',
  'a full brand kit can be saved');

select pg_temp.check_error($$update public.brand_kits set accent_color = 'orange' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_accent_color_check', 'accent colour must be #RRGGBB');
select pg_temp.check_error($$update public.brand_kits set cta_text = '' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_cta_text_check', 'CTA can''t be empty');
select pg_temp.check_error($$update public.brand_kits set cta_text = repeat('a', 31) where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_cta_text_check', 'CTA max 30 characters');
select pg_temp.check_error($$update public.brand_kits set end_card_style = 'neon' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_end_card_style_check', 'only known end-card styles');
select pg_temp.check_error($$update public.brand_kits set instagram_handle = '@glow' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_instagram_handle_check', 'Instagram handle is stored without @');
select pg_temp.check_error($$update public.brand_kits set tone_of_voice = 'sarcastic' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_tone_of_voice_check', 'only the 4 tones');
select pg_temp.check_error($$update public.brand_kits set font = 'Comic Sans' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_font_check', 'font is an id like "poppins"');
select pg_temp.check_error($$update public.brand_kits set website_url = 'javascript:alert(1)' where id = '00000000-0000-4000-8000-000000000071'$$,
  'brand_kits_website_url_check', 'website must be an http(s) address');

-- ---------- 2. set_default_brand_kit, as a signed-in member ----------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);

select public.set_default_brand_kit('00000000-0000-4000-8000-000000000072');
select pg_temp.check(
  (select array_agg(id order by id) from public.brand_kits where is_default
     and workspace_id = '00000000-0000-4000-8000-0000000000a2') = array['00000000-0000-4000-8000-000000000072'::uuid],
  'the chosen kit is now the only default of its workspace');

select public.set_default_brand_kit('00000000-0000-4000-8000-000000000072');
select pg_temp.check((select count(*) from public.brand_kits where is_default
  and workspace_id = '00000000-0000-4000-8000-0000000000a2') = 1, 'choosing the default again changes nothing');

-- user 1 can't see (or change) workspace B's kits
select pg_temp.check_error($$select public.set_default_brand_kit('00000000-0000-4000-8000-000000000073')$$,
  'Brand kit not found', 'members can''t touch another workspace''s kits');
reset role;
select pg_temp.check((select is_default from public.brand_kits where id = '00000000-0000-4000-8000-000000000073'),
  'workspace B''s default is unchanged');

-- visitors can't call it
set local role anon;
select pg_temp.check_error($$select public.set_default_brand_kit('00000000-0000-4000-8000-000000000071')$$,
  'permission denied', 'visitors can''t call set_default_brand_kit');
reset role;

select n as all_brand_kit_tests_passed from test_count;

rollback;
