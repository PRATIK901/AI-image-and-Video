-- =====================================================================================
-- 1. Accounts: profiles, workspaces, workspace members + shared helpers
-- =====================================================================================
-- A *workspace* is one brand / company account. Everything a brand owns (products,
-- ads, credits, billing) belongs to a workspace, and users see a workspace's rows only
-- if they are a member of it (Row Level Security, below).
--
-- Conventions used in every migration:
--   * ids are uuid (gen_random_uuid()), timestamps are timestamptz (UTC)
--   * created_at / updated_at on every table that can change; updated_at is set by a trigger
--   * RLS is enabled in the same file that creates the table, so a table is never exposed
--   * the service role (server code with SUPABASE_SERVICE_ROLE_KEY) bypasses RLS
--   * `(select auth.uid())` instead of `auth.uid()` in policies: Postgres then runs it once
--     per query instead of once per row (Supabase performance advice)

-- ---------- Shared helpers ----------

-- Keeps updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Blocks UPDATE and DELETE on append-only tables (credit ledger, declarations, audit log).
-- Changes made by a foreign-key cascade are allowed (pg_trigger_depth() > 1), so deleting a
-- whole workspace or user still works.
create or replace function public.prevent_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  raise exception '% is append-only: add a new row instead of changing or deleting one', tg_table_name;
end;
$$;

-- ---------- Types ----------

create type public.workspace_role as enum ('owner', 'admin', 'member');

-- ---------- profiles: one row per signed-in user (auth.users) ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile of each user. Created automatically on sign-up.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- workspaces: a brand / company account ----------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  -- URL-friendly name, e.g. "glow-skincare"
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- ISO country code, e.g. "IN" (decides INR/USD billing and taxes)
  country text check (country ~ '^[A-Z]{2}$'),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  -- Indian GST number for invoices (optional)
  gstin text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.workspaces is 'A brand / company account. Owns products, ads, credits and billing.';

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

-- The workspace a user lands in after login.
alter table public.profiles
  add column default_workspace_id uuid references public.workspaces (id) on delete set null;

-- ---------- workspace_members: who belongs to which workspace ----------

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.workspace_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

comment on table public.workspace_members is 'Membership of users in workspaces, with role owner / admin / member.';

-- "Which workspaces is this user in?" (used by every RLS check)
create index workspace_members_user_id_idx on public.workspace_members (user_id);

create trigger workspace_members_set_updated_at
  before update on public.workspace_members
  for each row execute function public.set_updated_at();

-- ---------- RLS helper functions ----------
-- SECURITY DEFINER: they read workspace_members without going through its own RLS
-- (otherwise the policy on workspace_members would call itself forever).

create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_workspace_role(ws uuid, roles public.workspace_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = any (roles)
  );
$$;

-- ---------- Triggers that create rows automatically ----------

-- New sign-up → profile row (name and avatar from Google, if any).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- New workspace → its creator becomes the owner (and it becomes their default workspace
-- if they don't have one yet).
create or replace function public.handle_new_workspace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.workspace_members (workspace_id, user_id, role)
    values (new.id, new.created_by, 'owner');

    update public.profiles
    set default_workspace_id = new.id
    where id = new.created_by and default_workspace_id is null;
  end if;
  return new;
end;
$$;

create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function public.handle_new_workspace();

-- Trigger functions are not meant to be called directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_workspace() from public, anon, authenticated;

-- ---------- Row Level Security ----------

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

-- profiles: you see yourself and the people in your workspaces; you edit only yourself.
create policy "profiles: read self and teammates"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.workspace_members mine
      join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
    )
  );

create policy "profiles: update self"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and (default_workspace_id is null or public.is_workspace_member(default_workspace_id))
  );

-- workspaces: members read; anyone signed in can create one (becoming its owner);
-- owners/admins rename it; only owners delete it.
-- (created_by also counts, so `insert … returning` works: the owner membership is added by
-- the trigger right after the insert.)
create policy "workspaces: members read"
  on public.workspaces for select to authenticated
  using (public.is_workspace_member(id) or created_by = (select auth.uid()));

create policy "workspaces: signed-in users create"
  on public.workspaces for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "workspaces: owners and admins update"
  on public.workspaces for update to authenticated
  using (public.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]))
  with check (public.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]));

create policy "workspaces: owners delete"
  on public.workspaces for delete to authenticated
  using (public.has_workspace_role(id, array['owner']::public.workspace_role[]));

-- workspace_members: members see the team; owners/admins manage it, but only owners can
-- create, change or remove an owner; anyone can leave a workspace.
create policy "members: members read"
  on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "members: owners and admins add"
  on public.workspace_members for insert to authenticated
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[])
    -- only an owner can create another owner
    and (role <> 'owner' or public.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]))
  );

create policy "members: owners and admins change roles"
  on public.workspace_members for update to authenticated
  using (
    public.has_workspace_role(workspace_id, array['owner']::public.workspace_role[])
    or (role <> 'owner' and public.has_workspace_role(workspace_id, array['admin']::public.workspace_role[]))
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[])
    and (role <> 'owner' or public.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]))
  );

create policy "members: owners and admins remove, anyone leaves"
  on public.workspace_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.has_workspace_role(workspace_id, array['owner']::public.workspace_role[])
    or (role <> 'owner' and public.has_workspace_role(workspace_id, array['admin']::public.workspace_role[]))
  );

-- Table privileges (RLS above decides which rows). Supabase grants everything to anon and
-- authenticated by default, so each migration revokes that and grants back only what is
-- needed. Signed-out visitors (anon) get nothing.
revoke all on public.profiles, public.workspaces, public.workspace_members from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.workspaces, public.workspace_members to authenticated;
