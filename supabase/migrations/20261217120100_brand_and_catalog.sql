-- =====================================================================================
-- 2. Brand kits, products, product images (per workspace)
--    + presenter and voice libraries (shared by everyone)
-- =====================================================================================
-- Files (logos, photos, previews) live in Cloudflare R2. Columns ending in `_key` store
-- the R2 object key (e.g. "ws/<id>/products/<id>/1.jpg"), never a provider URL
-- (those expire).

create type public.ad_language as enum (
  'english', 'hindi', 'hinglish',
  -- planned next (CLAUDE.md §1)
  'tamil', 'telugu', 'bengali', 'marathi'
);

-- ---------- brand_kits: logo, colours, tone of voice ----------

create table public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null default 'Default' check (char_length(name) between 1 and 80),
  logo_key text,
  primary_color text check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text check (secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  font text,
  -- e.g. "friendly, playful, no slang"
  tone_of_voice text,
  default_language public.ad_language not null default 'english',
  website_url text,
  -- text on the end card, e.g. "Shop now at glow.in"
  end_card_text text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- lets child tables check they point to a kit of the same workspace
  unique (id, workspace_id)
);

create index brand_kits_workspace_id_idx on public.brand_kits (workspace_id);
-- at most one default kit per workspace
create unique index brand_kits_one_default_idx on public.brand_kits (workspace_id) where is_default;

create trigger brand_kits_set_updated_at
  before update on public.brand_kits
  for each row execute function public.set_updated_at();

-- ---------- products: what the ads are about ----------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  description text,
  -- product page the user pasted (we read name, price, photos from it)
  source_url text,
  price numeric(12, 2) check (price >= 0),
  currency text check (currency in ('INR', 'USD')),
  -- e.g. "Beauty & skincare", "Fashion"
  category text,
  -- anything extracted from the product page (features, ingredients, …)
  details jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id)
);

create index products_workspace_id_idx on public.products (workspace_id, created_at desc);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- product_images: uploaded, scraped or AI-generated product photos ----------

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  product_id uuid not null,
  storage_key text not null,
  source text not null check (source in ('upload', 'scraped', 'generated')),
  -- generated images are AI content and must stay labelled (CLAUDE.md §7.5)
  is_ai_generated boolean not null default false,
  width integer check (width > 0),
  height integer check (height > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  -- the image and its product always belong to the same workspace
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete cascade,
  check (source <> 'generated' or is_ai_generated)
);

create index product_images_product_id_idx on public.product_images (product_id, sort_order);
create index product_images_workspace_id_idx on public.product_images (workspace_id);

-- ---------- presenters: library of AI presenters (shared) ----------

create table public.presenters (
  id uuid primary key default gen_random_uuid(),
  -- stable short id used in URLs and templates, e.g. "meera"
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  gender text check (gender in ('female', 'male', 'non_binary')),
  age_range text,
  description text,
  languages public.ad_language[] not null default '{english}',
  -- source image sent to the avatar model, preview poster and short preview video
  source_image_key text not null,
  preview_image_key text,
  preview_video_key text,
  -- CLAUDE.md §7.5: presenters are AI-generated faces. A real person is only allowed with
  -- a signed consent document on file.
  is_ai_generated boolean not null default true,
  consent_document_key text,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (is_ai_generated or consent_document_key is not null)
);

create index presenters_enabled_sort_idx on public.presenters (sort_order) where enabled;

create trigger presenters_set_updated_at
  before update on public.presenters
  for each row execute function public.set_updated_at();

-- ---------- voices: library of AI voices (shared) ----------

create table public.voices (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- who runs the voice model, e.g. "minimax" (through fal.ai)
  provider text not null,
  -- the voice id the provider expects
  provider_voice_id text not null,
  language public.ad_language not null,
  gender text check (gender in ('female', 'male', 'non_binary')),
  -- e.g. "Indian English", "Delhi Hindi"
  accent text,
  preview_audio_key text,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_voice_id)
);

create index voices_language_idx on public.voices (language, sort_order) where enabled;

create trigger voices_set_updated_at
  before update on public.voices
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------

alter table public.brand_kits enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.presenters enable row level security;
alter table public.voices enable row level security;

-- Workspace content: any member can read and edit.
create policy "brand_kits: members all"
  on public.brand_kits for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "products: members all"
  on public.products for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "product_images: members all"
  on public.product_images for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- Libraries: every signed-in user can read the enabled ones. Only the service role
-- (admin panel / scripts) adds or changes them.
create policy "presenters: signed-in users read enabled"
  on public.presenters for select to authenticated
  using (enabled);

create policy "voices: signed-in users read enabled"
  on public.voices for select to authenticated
  using (enabled);

revoke all on public.brand_kits, public.products, public.product_images,
  public.presenters, public.voices from anon, authenticated;
grant select, insert, update, delete on public.brand_kits, public.products,
  public.product_images to authenticated;
grant select on public.presenters, public.voices to authenticated;
