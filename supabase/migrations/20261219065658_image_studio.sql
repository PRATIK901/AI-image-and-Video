-- Image studio (/app/images): product image sets, background removal, upscaling, animated
-- product videos and saved ad creatives, in one gallery.
--
--   model types     'background_removal', 'upscale', 'animation' (+ one model row per endpoint
--                   AND type: "Animate this image" reuses the Kling 3.0 Standard endpoint of
--                   ad B-roll with its own price)
--   studio_images   one row per gallery item; AI items wait for their job and are filled in by
--                   a trigger on jobs when the job ends (webhook or cron, exactly once)
--
-- Scene presets and shapes are also listed in config/images.ts: change both together.

alter type public.model_type add value if not exists 'background_removal';
alter type public.model_type add value if not exists 'upscale';
alter type public.model_type add value if not exists 'animation';

alter table public.models drop constraint models_provider_endpoint_id_key;
alter table public.models
  add constraint models_provider_endpoint_type_key unique (provider, endpoint_id, type);

-- ---------- gallery ----------

create table public.studio_images (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  -- the image it was made from (cutout, upscale, video, creative)
  source_image_id uuid references public.studio_images (id) on delete set null,
  -- the AI job making it (none for creatives saved from the editor)
  job_id uuid references public.jobs (id) on delete set null,
  -- which of the job's output files (a set of 4 = one job per scene, positions 0…n-1)
  position smallint not null default 0 check (position between 0 and 5),
  -- one order of images (a set of 4 across 1–4 scenes)
  set_id uuid,
  kind text not null check (kind in ('scene', 'cutout', 'upscale', 'video', 'creative')),
  preset text check (preset in ('studio-white', 'lifestyle-home', 'festive-diwali', 'outdoor',
    'flat-lay', 'in-hand', 'ad-banner')),
  aspect text check (aspect in ('1:1', '4:5', '9:16')),
  status text not null default 'generating' check (status in ('generating', 'ready', 'failed')),
  storage_key text check (char_length(storage_key) <= 400),
  content_type text check (char_length(content_type) <= 100),
  width integer check (width > 0),
  height integer check (height > 0),
  duration_seconds numeric(6, 2) check (duration_seconds > 0),
  error text check (char_length(error) <= 1000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  ready_at timestamptz,
  constraint studio_images_ready_check check (status <> 'ready' or storage_key is not null),
  constraint studio_images_scene_check check (kind <> 'scene' or preset is not null)
);

create index studio_images_workspace_idx on public.studio_images (workspace_id, created_at desc);
create index studio_images_job_idx on public.studio_images (job_id) where job_id is not null;
create index studio_images_source_idx on public.studio_images (source_image_id)
  where source_image_id is not null;

-- ---------- a finished job fills in its gallery items ----------

-- a width / height from a provider's answer, or null when it isn't a sensible number
create or replace function public.studio_size(value jsonb)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(value) = 'number' and (value::text)::numeric between 1 and 20000
              then round((value::text)::numeric)::integer end;
$$;

create or replace function public.sync_studio_images_from_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'succeeded' then
    -- output = { files: [{ key, contentType, … }], result: <the provider's answer> }
    -- (src/server/jobs.ts); file n belongs to the item at position n
    update public.studio_images i
       set status = case when new.output -> 'files' -> i.position ->> 'key' is null
                         then 'failed' else 'ready' end,
           storage_key = new.output -> 'files' -> i.position ->> 'key',
           content_type = left(new.output -> 'files' -> i.position ->> 'contentType', 100),
           width = public.studio_size(coalesce(new.output -> 'result' -> 'images' -> i.position,
                                               new.output -> 'result' -> 'image') -> 'width'),
           height = public.studio_size(coalesce(new.output -> 'result' -> 'images' -> i.position,
                                                new.output -> 'result' -> 'image') -> 'height'),
           duration_seconds = case when i.kind = 'video' and new.input ->> 'duration' ~ '^[0-9]+$'
                                   then (new.input ->> 'duration')::numeric end,
           error = case when new.output -> 'files' -> i.position ->> 'key' is null
                        then 'The AI made fewer images than asked for.' end,
           ready_at = now()
     where i.job_id = new.id and i.status = 'generating';
  elsif new.status = 'failed' then
    update public.studio_images
       set status = 'failed', error = left(coalesce(new.error, 'The AI job failed.'), 1000)
     where job_id = new.id and status = 'generating';
  end if;
  return new;
end;
$$;

revoke all on function public.sync_studio_images_from_job() from public, anon, authenticated;

create trigger jobs_sync_studio_images
  after update of status on public.jobs
  for each row
  when (new.status in ('succeeded', 'failed') and old.status is distinct from new.status)
  execute function public.sync_studio_images_from_job();

-- ---------- Row Level Security ----------

alter table public.studio_images enable row level security;

-- members see and delete their workspace's items; the server (service role) creates them
-- and the job trigger fills them in
create policy "studio_images: members read"
  on public.studio_images for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy "studio_images: members delete"
  on public.studio_images for delete to authenticated
  using (public.is_workspace_member(workspace_id));

revoke all on public.studio_images from anon, authenticated;
grant select, delete on public.studio_images to authenticated;
grant all on public.studio_images to service_role;

-- live gallery (the browser subscribes after supabase.realtime.setAuth())
alter publication supabase_realtime add table public.studio_images;
