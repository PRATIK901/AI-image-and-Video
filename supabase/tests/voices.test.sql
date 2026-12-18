-- Tests for the voice library (supabase/migrations/20261218104157_voice_library.sql).
--
-- Run:  npm run db:test   (runs on the linked Supabase project)
-- Everything happens inside one transaction that ends with ROLLBACK: nothing is left behind.
-- On success the last result is: all_voice_tests_passed = <number of checks>.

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

-- ---------- test data: a voice model and a video model ----------

insert into public.models (id, slug, name, provider, endpoint_id, type, cost_usd_per_unit, unit, unit_size, credits) values
  ('00000000-0000-4000-8000-0000000000c1', 'test-tts', 'Test TTS', 'fal', 'test/tts', 'voice', 0.06, 'character', 1000, 0),
  ('00000000-0000-4000-8000-0000000000c2', 'test-video', 'Test video', 'fal', 'test/video', 'video', 0.1, 'second', 1, 0);

insert into public.voices (id, name, provider, provider_voice_id, language, gender, accent, model_id, style,
  language_boost, sample_text, preview_audio_key, enabled) values
  ('00000000-0000-4000-8000-0000000000a1', 'Test Advisor', 'minimax', 'test_hindi_male', 'hindi', 'male', 'Hindi',
   '00000000-0000-4000-8000-0000000000c1', 'warm', 'Hindi', 'नमस्ते!', 'voices/samples/a.mp3', true),
  ('00000000-0000-4000-8000-0000000000a2', 'Test Advisor', 'minimax', 'test_hindi_male', 'english', 'male', 'Indian English',
   '00000000-0000-4000-8000-0000000000c1', 'warm', 'English', 'Hello!', 'voices/samples/b.mp3', false);

-- ---------- 1. columns and checks ----------

select pg_temp.check((select count(*) from public.voices where provider_voice_id = 'test_hindi_male') = 2,
  'one provider voice can be saved for two languages');
select pg_temp.check_error($$insert into public.voices (name, provider, provider_voice_id, language)
  values ('Copy', 'minimax', 'test_hindi_male', 'hindi')$$,
  'voices_provider_voice_language_key', 'but only once per language');
select pg_temp.check_error($$update public.voices set style = 'sleepy' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'voices_style_check', 'only known styles');
select pg_temp.check_error($$update public.voices set language_boost = 'Tamil' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'voices_language_boost_check', 'language boost is English, Hindi or auto');
select pg_temp.check_error($$update public.voices set sample_text = repeat('a', 301) where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'voices_sample_text_check', 'sample text max 300 characters');
select pg_temp.check_error($$update public.voices set model_id = '00000000-0000-4000-8000-0000000000c2' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'A voice must use a voice model.', 'a video model can''t be a voice''s model');
select pg_temp.check_error($$delete from public.models where id = '00000000-0000-4000-8000-0000000000c1'$$,
  'violates foreign key', 'a model used by a voice can''t be deleted');

-- ---------- 2. what a signed-in user can read ----------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000e9', 'voice-test@example.com', '{}');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000e9","role":"authenticated"}', true);

select pg_temp.check(
  (select array_agg(language::text) from public.voices where provider_voice_id = 'test_hindi_male') = array['hindi'],
  'users see enabled voices only');
select pg_temp.check(
  (select style || '/' || sample_text from public.voices where id = '00000000-0000-4000-8000-0000000000a1') = 'warm/नमस्ते!',
  'users can read style and sample text');
select pg_temp.check_error($$update public.voices set name = 'X' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  'permission denied', 'users can''t change voices');
reset role;

select n as all_voice_tests_passed from test_count;

rollback;
