-- =====================================================================================
-- 9. Ad tier presets: which models a Standard / HD / Premium ad is made with
-- =====================================================================================
-- One row per tier. Change a tier's models here (no code change, no deploy). Rows are written
-- by scripts/seed-models.ts (npm run db:seed-models) and read by src/server/models.ts.
-- The tier's price is its avatar model's `credits` (see estimateCredits).

create table public.ad_tier_presets (
  tier public.ad_tier primary key,
  -- talking presenter (type avatar)
  avatar_model_id uuid not null references public.models (id) on delete restrict,
  -- voice-over (type voice)
  voice_model_id uuid not null references public.models (id) on delete restrict,
  -- B-roll clips (type video)
  broll_model_id uuid not null references public.models (id) on delete restrict,
  broll_clips smallint not null default 2 check (broll_clips between 0 and 6),
  broll_clip_seconds smallint not null default 5 check (broll_clip_seconds between 3 and 15),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.ad_tier_presets is
  'Models used for each ad tier (presenter, voice, B-roll). Written only by the service role.';

create index ad_tier_presets_avatar_idx on public.ad_tier_presets (avatar_model_id);
create index ad_tier_presets_voice_idx on public.ad_tier_presets (voice_model_id);
create index ad_tier_presets_broll_idx on public.ad_tier_presets (broll_model_id);

create trigger ad_tier_presets_set_updated_at
  before update on public.ad_tier_presets
  for each row execute function public.set_updated_at();

-- Each slot must hold the right kind of model (a voice model can't be the presenter, …).
create function public.check_tier_preset_models()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.models where id = new.avatar_model_id and type = 'avatar') then
    raise exception 'The presenter of the % preset must be an avatar model.', new.tier;
  end if;
  if not exists (select 1 from public.models where id = new.voice_model_id and type = 'voice') then
    raise exception 'The voice of the % preset must be a voice model.', new.tier;
  end if;
  if not exists (select 1 from public.models where id = new.broll_model_id and type = 'video') then
    raise exception 'The B-roll of the % preset must be a video model.', new.tier;
  end if;
  return new;
end;
$$;

create trigger ad_tier_presets_check_models
  before insert or update on public.ad_tier_presets
  for each row execute function public.check_tier_preset_models();

-- A model used by a preset can't change its type (it would break the preset).
create function public.check_model_type_in_presets()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type is distinct from old.type and exists (
    select 1 from public.ad_tier_presets
    where new.id in (avatar_model_id, voice_model_id, broll_model_id)
  ) then
    raise exception 'Model % is used by an ad tier preset, so its type can''t change.', old.slug;
  end if;
  return new;
end;
$$;

create trigger models_check_type_in_presets
  before update of type on public.models
  for each row execute function public.check_model_type_in_presets();

-- ---------- Row Level Security: everyone signed in reads, only the service role writes ----------

alter table public.ad_tier_presets enable row level security;

create policy "ad_tier_presets: signed-in users read"
  on public.ad_tier_presets for select to authenticated
  using (true);

revoke all on public.ad_tier_presets from anon, authenticated;
grant select on public.ad_tier_presets to authenticated;

revoke execute on function public.check_tier_preset_models(), public.check_model_type_in_presets()
  from public, anon, authenticated;
