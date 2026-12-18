-- Presenter library (Prompt 25): tags for the filters on /app/presenters and favourite presenters.
-- Presenters are made by scripts/generate-presenters.ts (service role). Allowed tag values are
-- the same as config/presenters.ts: change both together.

-- ---------- presenter tags ----------

alter table public.presenters
  add column region text,
  -- free text for people, e.g. "South Indian", "East Asian"
  add column ethnicity text,
  add column setting text,
  add column vibe text[] not null default '{}',
  -- the image prompt the face was made from (proof it is an invented person)
  add column generation_prompt text;

alter table public.presenters
  add constraint presenters_region_check check (region in ('india', 'global')),
  add constraint presenters_age_range_check check (age_range in ('20s', '30s', '40s', '50s')),
  add constraint presenters_setting_check
    check (setting in ('casual_selfie', 'studio', 'kitchen', 'gym', 'office', 'outdoor')),
  add constraint presenters_vibe_check check (
    cardinality(vibe) <= 4
    and vibe <@ array['friendly', 'energetic', 'calm', 'premium', 'professional', 'fun',
                      'sporty', 'homely']::text[]
  ),
  add constraint presenters_ethnicity_check check (char_length(ethnicity) between 1 and 60),
  add constraint presenters_generation_prompt_check
    check (char_length(generation_prompt) <= 4000);

comment on column public.presenters.generation_prompt is
  'Image prompt the AI face was generated from. Shows the presenter is an invented person.';

-- The prompt is for us, not for users: signed-in users may read every column but this one.
revoke select on public.presenters from authenticated;
grant select (id, slug, name, gender, age_range, description, languages, source_image_key,
  preview_image_key, preview_video_key, is_ai_generated, enabled, sort_order, created_at,
  updated_at, region, ethnicity, setting, vibe) on public.presenters to authenticated;

-- ---------- presenter_favorites: each user's favourite presenters ----------

create table public.presenter_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  presenter_id uuid not null references public.presenters (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, presenter_id)
);

comment on table public.presenter_favorites is
  'Presenters a user marked as favourite (♥ on /app/presenters). Private to that user.';

create index presenter_favorites_presenter_id_idx on public.presenter_favorites (presenter_id);

alter table public.presenter_favorites enable row level security;

create policy "presenter_favorites: own rows read"
  on public.presenter_favorites for select to authenticated
  using (user_id = (select auth.uid()));

-- Only presenters the user can see (enabled ones), only for themselves.
create policy "presenter_favorites: own rows add"
  on public.presenter_favorites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.presenters p where p.id = presenter_id and p.enabled)
  );

create policy "presenter_favorites: own rows remove"
  on public.presenter_favorites for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.presenter_favorites from anon, authenticated;
grant select, insert, delete on public.presenter_favorites to authenticated;
grant all on public.presenter_favorites to service_role;
