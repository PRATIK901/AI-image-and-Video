-- =====================================================================================
-- 5. Compliance: AI-content declarations, abuse reports, audit log
-- =====================================================================================

create type public.report_reason as enum (
  'impersonation', 'misleading_claims', 'hate_or_harassment', 'sexual_content',
  'copyright', 'other'
);
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

-- ---------- declarations: proof that a user accepted the AI-content declaration ----------
-- India IT Rules 2026 (CLAUDE.md §7.5): users accept an AI-content declaration at sign-up.
-- One row per acceptance of one version of the text (append-only).

create table public.declarations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- what was accepted, e.g. 'ai_content' (sign-up declaration), 'terms', 'privacy'
  kind text not null default 'ai_content' check (kind ~ '^[a-z_]+$'),
  -- version of the text accepted, e.g. '2026-12-17'
  version text not null,
  accepted_at timestamptz not null default now(),
  ip_address inet,
  user_agent text,
  unique (user_id, kind, version)
);

create trigger declarations_append_only
  before update or delete on public.declarations
  for each row execute function public.prevent_change();

-- ---------- reports: abuse reports about generated content ----------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- signed-in reporter (null when sent by a visitor through a server route)
  reporter_id uuid references public.profiles (id) on delete set null,
  reporter_email text,
  -- what is reported (any of these may be set)
  workspace_id uuid references public.workspaces (id) on delete set null,
  ad_variant_id uuid references public.ad_variants (id) on delete set null,
  content_url text,
  reason public.report_reason not null,
  details text check (char_length(details) <= 5000),
  status public.report_status not null default 'open',
  resolution_note text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reporter_id is not null or reporter_email is not null)
);

create index reports_open_idx on public.reports (created_at) where status in ('open', 'reviewing');
create index reports_reporter_id_idx on public.reports (reporter_id);
create index reports_workspace_id_idx on public.reports (workspace_id);
create index reports_ad_variant_id_idx on public.reports (ad_variant_id);

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- ---------- audit_log: who did what (append-only) ----------

create table public.audit_log (
  id bigint generated always as identity primary key,
  workspace_id uuid references public.workspaces (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  -- e.g. 'member.added', 'credits.granted', 'presenter.disabled'
  action text not null check (action ~ '^[a-z_]+(\.[a-z_]+)+$'),
  target_table text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

create index audit_log_workspace_idx on public.audit_log (workspace_id, created_at desc);
create index audit_log_actor_id_idx on public.audit_log (actor_id);

create trigger audit_log_append_only
  before update or delete on public.audit_log
  for each row execute function public.prevent_change();

-- ---------- Row Level Security ----------

alter table public.declarations enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;

-- declarations: users record and read their own acceptances.
create policy "declarations: users read own"
  on public.declarations for select to authenticated
  using (user_id = (select auth.uid()));

create policy "declarations: users accept for themselves"
  on public.declarations for insert to authenticated
  with check (user_id = (select auth.uid()));

-- reports: signed-in users file reports and see their own. The reported workspace does NOT
-- see them (protects the reporter); moderators use the service role.
create policy "reports: users read own"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));

create policy "reports: users file"
  on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- audit_log: owners and admins read their workspace's history; only the service role writes.
create policy "audit_log: owners and admins read"
  on public.audit_log for select to authenticated
  using (
    workspace_id is not null
    and public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[])
  );

revoke all on public.declarations, public.reports, public.audit_log from anon, authenticated;
grant select on public.declarations, public.audit_log to authenticated;
-- users can't fake when or from where they accepted: the server fills ip / user agent
grant insert (user_id, kind, version) on public.declarations to authenticated;
grant select (id, reporter_id, workspace_id, ad_variant_id, content_url, reason, details, status,
  created_at, updated_at)
  on public.reports to authenticated;
grant insert (reporter_id, workspace_id, ad_variant_id, content_url, reason, details)
  on public.reports to authenticated;
