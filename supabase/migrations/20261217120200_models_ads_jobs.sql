-- =====================================================================================
-- 3. AI models, ad projects, ad variants, provider jobs, render tasks
-- =====================================================================================
-- Flow (CLAUDE.md §7): the Generate API reserves credits and creates `jobs` (one per
-- provider call: script, voice, presenter, B-roll…) with a webhook URL. The webhook marks
-- each job done and copies its file to R2. When all parts of a variant are ready, a
-- `render_tasks` row tells the FFmpeg worker to assemble the final ad.

create type public.ad_tier as enum ('standard', 'hd', 'premium');
create type public.ad_format as enum ('9:16', '4:5', '1:1');
create type public.ai_provider as enum ('fal', 'prodia', 'openrouter');
create type public.model_type as enum ('avatar', 'lipsync', 'voice', 'video', 'image', 'text');
create type public.model_unit as enum ('second', 'character', 'image', 'request', 'token');
create type public.job_kind as enum ('script', 'voice', 'avatar', 'broll', 'lipsync', 'image');
create type public.job_status as enum ('queued', 'running', 'succeeded', 'failed');
create type public.project_status as enum ('draft', 'active', 'archived');
create type public.variant_kind as enum ('original', 'hook', 'translation');
create type public.variant_status as enum ('draft', 'queued', 'generating', 'rendering', 'ready', 'failed');

-- ---------- models: every AI model we resell, with our cost and its credit price ----------
-- Single place for endpoint ids and prices (CLAUDE.md §5) — never hard-code them in code.
-- Keep `credits` in sync with creditCosts in config/pricing.ts.

create table public.models (
  id uuid primary key default gen_random_uuid(),
  -- our own stable key used in code, e.g. "flashtalk", "kling-avatar-v2-standard"
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9.]+)*$'),
  name text not null,
  provider public.ai_provider not null,
  -- provider endpoint id, e.g. "fal-ai/flashtalk" (verify in the provider docs)
  endpoint_id text not null,
  type public.model_type not null,
  -- which ad quality this model is used for (null for scripts, images…)
  tier public.ad_tier,
  -- what WE pay: cost_usd_per_unit for every `unit_size` units of `unit`
  -- e.g. $0.02 per 1 second; $0.06 per 1000 characters; $0.014 per 5 seconds
  cost_usd_per_unit numeric(12, 6) not null check (cost_usd_per_unit >= 0),
  unit public.model_unit not null,
  unit_size integer not null default 1 check (unit_size > 0),
  -- what the USER pays in credits for one use of this model / product
  credits integer not null check (credits >= 0),
  -- small label in the UI, e.g. "Fast", "HD", "New"
  badge text,
  description text,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, endpoint_id)
);

create index models_type_sort_idx on public.models (type, sort_order) where enabled;

create trigger models_set_updated_at
  before update on public.models
  for each row execute function public.set_updated_at();

-- ---------- ad_projects: one product campaign, holding several ad variants ----------

create table public.ad_projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  product_id uuid,
  brand_kit_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  -- e.g. "problem-solution", "pov", "festival-offer"
  hook_style text,
  -- e.g. "diwali-sale" (Indian festival templates)
  template text,
  status public.project_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  -- product and brand kit must belong to the same workspace; deleting them only clears the link
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id),
  foreign key (brand_kit_id, workspace_id)
    references public.brand_kits (id, workspace_id) on delete set null (brand_kit_id)
);

create index ad_projects_workspace_id_idx on public.ad_projects (workspace_id, created_at desc);
create index ad_projects_product_id_idx on public.ad_projects (product_id);
create index ad_projects_brand_kit_id_idx on public.ad_projects (brand_kit_id);

create trigger ad_projects_set_updated_at
  before update on public.ad_projects
  for each row execute function public.set_updated_at();

-- ---------- ad_variants: one ad (hook + script + presenter + voice + language) ----------

create table public.ad_variants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  -- hook variations and translations point to the ad they were made from
  parent_variant_id uuid,
  kind public.variant_kind not null default 'original',
  hook_text text,
  script text,
  language public.ad_language not null default 'english',
  presenter_id uuid references public.presenters (id) on delete restrict,
  voice_id uuid references public.voices (id) on delete restrict,
  tier public.ad_tier not null default 'standard',
  formats public.ad_format[] not null default '{9:16}' check (cardinality(formats) > 0),
  status public.variant_status not null default 'draft',
  duration_seconds numeric(6, 2) check (duration_seconds > 0),
  -- finished files in R2, per format: {"9:16": "ws/…/ad.mp4", "1:1": "…"}
  outputs jsonb not null default '{}'::jsonb,
  thumbnail_key text,
  -- free-trial ads are watermarked
  watermarked boolean not null default false,
  -- set by the worker once the "AI-generated" label is written into the file metadata
  -- (India IT Rules 2026, CLAUDE.md §7.5)
  ai_label_embedded boolean not null default false,
  error text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  foreign key (project_id, workspace_id)
    references public.ad_projects (id, workspace_id) on delete cascade,
  foreign key (parent_variant_id, workspace_id)
    references public.ad_variants (id, workspace_id) on delete set null (parent_variant_id)
);

create index ad_variants_project_id_idx on public.ad_variants (project_id, created_at);
create index ad_variants_workspace_status_idx on public.ad_variants (workspace_id, status);
create index ad_variants_parent_idx on public.ad_variants (parent_variant_id);

create trigger ad_variants_set_updated_at
  before update on public.ad_variants
  for each row execute function public.set_updated_at();

-- ---------- jobs: one call to an AI provider ----------

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  ad_variant_id uuid,
  kind public.job_kind not null,
  model_id uuid not null references public.models (id) on delete restrict,
  provider public.ai_provider not null,
  -- the provider's id for this request (used to match its webhook)
  provider_request_id text,
  status public.job_status not null default 'queued',
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  -- what the provider charged us
  cost_usd numeric(12, 6) check (cost_usd >= 0),
  credits_reserved integer not null default 0 check (credits_reserved >= 0),
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- deleting an ad keeps its jobs (they are our cost and credit records)
  foreign key (ad_variant_id, workspace_id)
    references public.ad_variants (id, workspace_id) on delete set null (ad_variant_id)
);

-- webhook lookup: "which job is this provider request?"
create unique index jobs_provider_request_idx on public.jobs (provider, provider_request_id)
  where provider_request_id is not null;
create index jobs_workspace_id_idx on public.jobs (workspace_id, created_at desc);
create index jobs_ad_variant_id_idx on public.jobs (ad_variant_id);
create index jobs_model_id_idx on public.jobs (model_id);
-- finding stuck jobs
create index jobs_unfinished_idx on public.jobs (created_at) where status in ('queued', 'running');

create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- ---------- render_tasks: FFmpeg work for the worker (/worker on Railway) ----------

create table public.render_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  ad_variant_id uuid not null,
  format public.ad_format not null,
  status public.job_status not null default 'queued',
  -- timeline for the worker: presenter clip, B-roll, captions, logo, music, end card
  input jsonb not null default '{}'::jsonb,
  output_key text,
  attempts integer not null default 0 check (attempts >= 0),
  -- which worker instance picked it up
  worker_id text,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (ad_variant_id, workspace_id)
    references public.ad_variants (id, workspace_id) on delete cascade
);

-- the worker's queue: oldest queued task first
create index render_tasks_queue_idx on public.render_tasks (created_at) where status = 'queued';
create index render_tasks_ad_variant_id_idx on public.render_tasks (ad_variant_id);
create index render_tasks_workspace_id_idx on public.render_tasks (workspace_id);

-- Live status in the browser (Supabase Realtime). Realtime still applies RLS.
alter publication supabase_realtime add table public.ad_variants, public.render_tasks;

create trigger render_tasks_set_updated_at
  before update on public.render_tasks
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------

alter table public.models enable row level security;
alter table public.ad_projects enable row level security;
alter table public.ad_variants enable row level security;
alter table public.jobs enable row level security;
alter table public.render_tasks enable row level security;

-- models: every signed-in user reads the enabled ones; only the service role writes.
create policy "models: signed-in users read enabled"
  on public.models for select to authenticated
  using (enabled);

-- ad_projects: members read and edit.
create policy "ad_projects: members all"
  on public.ad_projects for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- ad_variants: members read, create drafts and edit them; the server (service role)
-- sets status, outputs and labels (see the column grants below).
create policy "ad_variants: members read"
  on public.ad_variants for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "ad_variants: members create"
  on public.ad_variants for insert to authenticated
  with check (public.is_workspace_member(workspace_id));

create policy "ad_variants: members edit"
  on public.ad_variants for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "ad_variants: members delete"
  on public.ad_variants for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- jobs and render tasks: members read (live status); only the service role writes.
create policy "jobs: members read"
  on public.jobs for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "render_tasks: members read"
  on public.render_tasks for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- ---------- Privileges ----------

revoke all on public.models, public.ad_projects, public.ad_variants, public.jobs,
  public.render_tasks from anon, authenticated;

-- Our costs (cost_usd_per_unit, jobs.cost_usd) are business data: signed-in users can read
-- every OTHER column. From the browser, select columns by name (`select('id, name, …')`);
-- `select('*')` on these two tables fails with "permission denied".
grant select (id, slug, name, provider, endpoint_id, type, tier, unit, unit_size, credits,
  badge, description, enabled, sort_order, created_at, updated_at)
  on public.models to authenticated;

grant select (id, workspace_id, ad_variant_id, kind, model_id, provider, provider_request_id,
  status, input, output, credits_reserved, error, started_at, finished_at, created_at,
  updated_at)
  on public.jobs to authenticated;

grant select on public.render_tasks to authenticated;

grant select, insert, update, delete on public.ad_projects to authenticated;

-- ad_variants: users may only write the creative fields, never status / outputs /
-- watermark / AI-label flags (those are set by trusted server code).
grant select, delete on public.ad_variants to authenticated;
grant insert (workspace_id, project_id, parent_variant_id, kind, hook_text, script, language,
  presenter_id, voice_id, tier, formats, created_by)
  on public.ad_variants to authenticated;
grant update (hook_text, script, language, presenter_id, voice_id, tier, formats)
  on public.ad_variants to authenticated;
