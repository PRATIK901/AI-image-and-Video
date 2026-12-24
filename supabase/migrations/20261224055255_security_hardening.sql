-- Security review (Prompt 46). Signed-in users talk to the database directly through the
-- Supabase API (the browser holds a valid session), so RLS must refuse everything the app
-- itself doesn't do for them. Found: a few doors the app never uses were still open.

-- ---------------------------------------------------------------------------------------------
-- 1. ad_variants: written only by the orchestrator (service role). A user who edited a version's
--    script, hook or tier directly could have it re-made by "Retry" without the content check
--    and at the wrong price. Users keep reading their versions (and the delete rule: an ad's
--    versions go with it).
-- ---------------------------------------------------------------------------------------------
drop policy "ad_variants: members create" on public.ad_variants;
drop policy "ad_variants: members edit" on public.ad_variants;
revoke insert, update on public.ad_variants from authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. reports: filed only through file_ad_report() (limits per IP and share link, IP hashed).
--    A direct insert skipped those limits.
-- ---------------------------------------------------------------------------------------------
drop policy "reports: users file" on public.reports;
revoke insert on public.reports from authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. ad_projects: users write drafts (the wizard). Once an ad is started, the server owns it:
--    its settings feed the render (end-card text, captions, AI label…) after the content check,
--    and its status follows the work. Users may only rename it and turn its share link on / off;
--    deleting a started ad goes through the server (refused while it is being made, files too).
-- ---------------------------------------------------------------------------------------------
create function public.guard_ad_project_change()
returns trigger
language plpgsql
-- runs as the caller: current_user tells a signed-in user (authenticated) from the server
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return coalesce(new, old); -- server code, database functions, migrations
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'New ads start as drafts' using errcode = '42501';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.status <> 'draft' then
      raise exception 'Started ads are deleted by the server' using errcode = '42501';
    end if;
    return old;
  end if;

  -- UPDATE
  if new.status is distinct from old.status then
    raise exception 'Only the server changes an ad''s status' using errcode = '42501';
  end if;
  if old.status <> 'draft'
    and (to_jsonb(new) - array['name', 'share_id', 'updated_at'])
      is distinct from (to_jsonb(old) - array['name', 'share_id', 'updated_at']) then
    raise exception 'A started ad can only be renamed or shared' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_ad_project_change() from public, anon, authenticated;

create trigger ad_projects_guard
  before insert or update or delete on public.ad_projects
  for each row execute function public.guard_ad_project_change();

-- ---------------------------------------------------------------------------------------------
-- 4. File names users may write (product photos, logos) must be in their own workspace's
--    folder. Otherwise someone could point a photo at another team's video (render file names
--    are visible on share pages): it would show in their ads, and deleting the photo would
--    delete the other team's file. (The app already checks uploads with isUploadKeyOf().)
--    No rows existed outside their folder when this was written (checked 2026-12-24).
-- ---------------------------------------------------------------------------------------------
alter table public.product_images
  add constraint product_images_key_in_workspace
  check (
    storage_key like 'workspaces/' || workspace_id::text || '/%'
    and position('..' in storage_key) = 0
  );

alter table public.brand_kits
  add constraint brand_kits_logo_keys_in_workspace
  check (
    (logo_key is null
      or (logo_key like 'workspaces/' || workspace_id::text || '/%' and position('..' in logo_key) = 0))
    and (logo_dark_key is null
      or (logo_dark_key like 'workspaces/' || workspace_id::text || '/%'
        and position('..' in logo_dark_key) = 0))
  );
