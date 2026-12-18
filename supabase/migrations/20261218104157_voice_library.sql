-- Voice library (Prompt 26): which TTS model a voice uses, its style, how the model is told the
-- language, and the sample line. Voices are written by scripts/seed-voices.ts (service role).
-- Allowed styles and language boosts are the same as config/voices.ts: change both together.

alter table public.voices
  -- the TTS model (models row of type "voice") this voice is spoken with
  add column model_id uuid references public.models (id) on delete restrict,
  add column style text,
  -- MiniMax language_boost: helps the model read English, Hindi, or a mix ("auto")
  add column language_boost text not null default 'auto',
  -- what the sample (preview_audio_key) says
  add column sample_text text;

alter table public.voices
  add constraint voices_style_check
    check (style in ('warm', 'energetic', 'calm', 'professional', 'fun')),
  add constraint voices_language_boost_check check (language_boost in ('English', 'Hindi', 'auto')),
  add constraint voices_sample_text_check check (char_length(sample_text) between 1 and 300),
  add constraint voices_accent_check check (char_length(accent) between 1 and 40);

-- One provider voice can speak several languages (MiniMax's Hindi voices also do Indian English
-- and Hinglish): unique per language instead of per voice.
alter table public.voices drop constraint voices_provider_provider_voice_id_key;
alter table public.voices
  add constraint voices_provider_voice_language_key unique (provider, provider_voice_id, language);

create index voices_model_id_idx on public.voices (model_id);

-- Only voice models can speak.
create function public.check_voice_model()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.model_id is not null
     and not exists (select 1 from public.models m where m.id = new.model_id and m.type = 'voice') then
    raise exception 'A voice must use a voice model.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger voices_check_model
  before insert or update of model_id on public.voices
  for each row execute function public.check_voice_model();

revoke execute on function public.check_voice_model() from public, anon, authenticated;
