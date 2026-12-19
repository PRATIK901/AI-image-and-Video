-- Ad library (Prompt 32): public share links for finished ads.
--
-- ad_projects.share_id: the random id in a share link (/v/<share_id>); null = not shared.
-- Made by the app (16 random bytes, base64url = 22 characters) when a member presses
-- "Copy share link", cleared by "Stop sharing". The public page reads shared ads with the
-- service role (only ready videos, by this id), so no new policy is needed: members already
-- read and edit their own ad_projects rows (RLS "ad_projects: members all").

alter table public.ad_projects
  add column share_id text,
  -- long and random only: a share link must not be guessable
  add constraint ad_projects_share_id_format check (share_id ~ '^[A-Za-z0-9_-]{20,64}$');

create unique index ad_projects_share_id_idx on public.ad_projects (share_id)
  where share_id is not null;

-- The library's "oldest first" and "name" sorts and its product filter use the existing
-- (workspace_id, created_at desc) and (product_id) indexes.
