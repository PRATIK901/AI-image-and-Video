-- Create-ad wizard (Prompt 27): an ad project keeps the wizard's choices in `settings`, so a
-- draft (status 'draft') can be left and continued later, and a generated project keeps the
-- order it was made from. Shape: src/lib/ad-draft.ts (adDraftSchema).

alter table public.ad_projects
  add column settings jsonb not null default '{}'::jsonb;

alter table public.ad_projects
  add constraint ad_projects_settings_check check (
    jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 60000
  );

comment on column public.ad_projects.settings is
  'Create-ad wizard choices (product, script, presenter, voice, style, formats). See src/lib/ad-draft.ts.';

-- "Continue a draft" on /app/create: newest drafts of a workspace.
create index ad_projects_drafts_idx on public.ad_projects (workspace_id, updated_at desc)
  where status = 'draft';
