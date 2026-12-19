-- =====================================================================================
-- Safety (Prompt 36): output safety-check models, "Report this ad" from share pages,
-- moderation blocks in the audit log.
-- =====================================================================================

-- ---------- models: safety checks of finished images and video frames ----------
-- safety_check  = an NSFW classifier on images (fal-ai/x-ailab/nsfw)
-- frame_extract = pulls one frame out of a video so it can be checked (fal-ai/ffmpeg-api/extract-frame)
-- Both cost us a little and are free for users (credits 0). Rows come from scripts/seed-models.ts.
alter type public.model_type add value if not exists 'safety_check';
alter type public.model_type add value if not exists 'frame_extract';

-- ---------- reports from the public share page (/v/<share id>) ----------
-- Visitors aren't signed in: they give an email, and the server files the report through
-- file_ad_report() below (service role). Their IP is stored only as a keyed hash, for limits.
alter table public.reports
  add column reporter_ip_hash text check (reporter_ip_hash ~ '^[0-9a-f]{64}$'),
  add column share_id text check (share_id ~ '^[A-Za-z0-9_-]{20,64}$');

create index reports_ip_hash_idx on public.reports (reporter_ip_hash, created_at)
  where reporter_ip_hash is not null;
create index reports_share_id_idx on public.reports (share_id, created_at)
  where share_id is not null;

/**
 * Files a report about a shared ad. Checks the share link is live and the version belongs to
 * it, and keeps limits per visitor (5 an hour) and per ad (30 a day). Errors: AD_NOT_FOUND,
 * VERSION_NOT_FOUND, TOO_MANY_REPORTS, EMAIL_REQUIRED.
 */
create function public.file_ad_report(
  p_share_id text,
  p_variant_id uuid,
  p_reason public.report_reason,
  p_details text,
  p_email text,
  p_ip_hash text,
  p_content_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.ad_projects%rowtype;
  v_id uuid;
begin
  if coalesce(trim(p_email), '') = '' then
    raise exception 'EMAIL_REQUIRED';
  end if;
  select * into v_project from public.ad_projects
    where share_id = p_share_id and status <> 'draft';
  if not found then
    raise exception 'AD_NOT_FOUND';
  end if;
  if p_variant_id is not null and not exists (
    select 1 from public.ad_variants where id = p_variant_id and project_id = v_project.id
  ) then
    raise exception 'VERSION_NOT_FOUND';
  end if;

  -- one visitor's (or one ad's) reports are counted one at a time
  perform pg_advisory_xact_lock(hashtext('file_ad_report:' || p_share_id));
  if p_ip_hash is not null and (
    select count(*) from public.reports
      where reporter_ip_hash = p_ip_hash and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'TOO_MANY_REPORTS';
  end if;
  if (
    select count(*) from public.reports
      where share_id = p_share_id and created_at > now() - interval '1 day'
  ) >= 30 then
    raise exception 'TOO_MANY_REPORTS';
  end if;

  insert into public.reports (reporter_email, workspace_id, ad_variant_id, content_url, reason,
      details, reporter_ip_hash, share_id)
    values (left(trim(p_email), 320), v_project.workspace_id, p_variant_id, p_content_url,
      p_reason, left(nullif(trim(p_details), ''), 5000), p_ip_hash, p_share_id)
    returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.file_ad_report(text, uuid, public.report_reason, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.file_ad_report(text, uuid, public.report_reason, text, text, text, text)
  to service_role;

-- Signed-in users still read only the report columns granted in 20261217120400_compliance.sql
-- (not the new IP hash or share id).

-- ---------- audit_log: moderation blocks, for review ----------
-- Written by the server (service role): 'moderation.text_blocked' (user text or prompts),
-- 'moderation.output_blocked' (a generated image or video frame), 'report.filed'.
create index audit_log_moderation_idx on public.audit_log (created_at desc)
  where action like 'moderation.%';
