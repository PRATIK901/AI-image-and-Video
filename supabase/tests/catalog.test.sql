-- Tests for the ad tier presets (supabase/migrations/20261217160000_ad_tier_presets.sql).
--
-- Run:  npm run db:test   (with the credit tests; runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_catalog_tests_passed = <number of checks>.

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

-- test models (own slugs, so the real catalog isn't touched)
insert into public.models (id, slug, name, provider, endpoint_id, type, cost_usd_per_unit, unit, credits) values
  ('00000000-0000-4000-8000-0000000000e1', 'test-avatar', 'Test avatar', 'fal', 'test/avatar', 'avatar', 0.01, 'second', 300),
  ('00000000-0000-4000-8000-0000000000e2', 'test-voice', 'Test voice', 'fal', 'test/voice', 'voice', 0.01, 'character', 0),
  ('00000000-0000-4000-8000-0000000000e3', 'test-video', 'Test video', 'fal', 'test/video', 'video', 0.01, 'second', 0);

-- start from no presets (the real ones come back with the rollback)
delete from public.ad_tier_presets;

insert into public.ad_tier_presets (tier, avatar_model_id, voice_model_id, broll_model_id)
  values ('standard', '00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000e3');
select pg_temp.check((select broll_clips = 2 and broll_clip_seconds = 5 from public.ad_tier_presets where tier = 'standard'),
  'a preset with the right model types is saved (2 × 5 s B-roll by default)');

select pg_temp.check_error($$insert into public.ad_tier_presets (tier, avatar_model_id, voice_model_id, broll_model_id)
  values ('hd', '00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000e3')$$,
  'must be an avatar model', 'a voice model can''t be the presenter');
select pg_temp.check_error($$insert into public.ad_tier_presets (tier, avatar_model_id, voice_model_id, broll_model_id)
  values ('hd', '00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-0000000000e3')$$,
  'must be a voice model', 'a video model can''t be the voice');
select pg_temp.check_error($$update public.ad_tier_presets set broll_model_id = '00000000-0000-4000-8000-0000000000e1' where tier = 'standard'$$,
  'must be a video model', 'an avatar model can''t be the B-roll');
select pg_temp.check_error($$update public.ad_tier_presets set broll_clips = 9 where tier = 'standard'$$,
  'violates check constraint', 'at most 6 B-roll clips');
select pg_temp.check_error($$update public.models set type = 'image' where id = '00000000-0000-4000-8000-0000000000e3'$$,
  'used by an ad tier preset', 'a model in a preset can''t change type');
select pg_temp.check_error($$delete from public.models where id = '00000000-0000-4000-8000-0000000000e1'$$,
  'foreign key constraint', 'a model in a preset can''t be deleted');

-- signed-in users read presets but can't change them
set local role authenticated;
select pg_temp.check((select count(*) from public.ad_tier_presets) = 1, 'signed-in users can read the presets');
select pg_temp.check_error($$update public.ad_tier_presets set broll_clips = 0$$,
  'permission denied', 'signed-in users can''t change presets');
reset role;
set local role anon;
select pg_temp.check_error($$select * from public.ad_tier_presets$$, 'permission denied', 'visitors can''t read presets');
reset role;

select n as all_catalog_tests_passed from test_count;

rollback;
