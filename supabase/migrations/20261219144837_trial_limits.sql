-- =====================================================================================
-- Trial limits: one free trial per person, at most a few new trials per IP address a day
-- =====================================================================================
-- trial_claims remembers every free trial that was given, by keyed hashes only (made on the
-- server with WEBHOOK_SECRET, src/server/visitor.ts): the normalised email (Gmail dots and
-- "+tags" removed), the Google account id and the IP address. No user id: a claim outlives a
-- deleted account, so deleting and signing up again doesn't give a second trial.
--
-- complete_onboarding() is replaced: it now takes these hashes and gives the trial credits
-- only when the email / Google account hasn't had a trial yet and the IP address had fewer
-- than p_max_trials_per_ip trials in 24 hours. Otherwise the workspace is still created,
-- without trial credits, and the refusal is logged in audit_log ('trial.refused').

create table public.trial_claims (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete set null,
  email_hash text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  google_hash text check (google_hash ~ '^[0-9a-f]{64}$'),
  ip_hash text check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create unique index trial_claims_email_idx on public.trial_claims (email_hash);
create unique index trial_claims_google_idx on public.trial_claims (google_hash)
  where google_hash is not null;
create index trial_claims_ip_idx on public.trial_claims (ip_hash, created_at)
  where ip_hash is not null;
create index trial_claims_workspace_idx on public.trial_claims (workspace_id);

comment on table public.trial_claims is
  'Free trials given (keyed hashes only). Written by complete_onboarding(); server only.';

-- Server only: no policies, so signed-in users and visitors can't read or write it.
alter table public.trial_claims enable row level security;
revoke all on public.trial_claims from public, anon, authenticated;
grant select, insert, update, delete on public.trial_claims to service_role;

-- The old version had other arguments and returned only the workspace id.
drop function public.complete_onboarding(
  uuid, text, public.job_role, text, text, text, text, jsonb, integer, inet, text);

create function public.complete_onboarding(
  p_user_id uuid,
  p_full_name text,
  p_job_role public.job_role,
  p_workspace_name text,
  p_country text,
  p_currency text,
  p_category text,
  -- what was accepted: [{"kind": "ai_content", "version": "2026-12-17"}, …]
  p_declarations jsonb,
  -- from config/pricing.ts (freeTrial.credits)
  p_trial_credits integer,
  -- keyed hashes (src/server/visitor.ts); google / ip may be null
  p_email_hash text,
  p_google_hash text,
  p_ip_hash text,
  -- from config/limits.ts (trialLimits.perIpPerDay)
  p_max_trials_per_ip integer,
  p_ip inet default null,
  p_user_agent text default null
)
returns table (workspace_id uuid, trial_granted boolean, trial_refusal text)
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_base text;
  v_slug text;
  v_workspace uuid;
  v_refusal text;
begin
  -- Lock the profile row: if the form is sent twice at once, the second call waits here.
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'No profile for user %', p_user_id;
  end if;

  -- Already finished (e.g. a double click): return the existing workspace, change nothing.
  if v_profile.onboarded_at is not null then
    return query select v_profile.default_workspace_id,
      exists (select 1 from public.trial_claims c where c.workspace_id = v_profile.default_workspace_id),
      null::text;
    return;
  end if;

  if jsonb_typeof(p_declarations) <> 'array' or jsonb_array_length(p_declarations) = 0 then
    raise exception 'At least one declaration must be accepted';
  end if;
  if p_trial_credits is null or p_trial_credits <= 0 then
    raise exception 'Trial credits must be positive';
  end if;
  if p_max_trials_per_ip is null or p_max_trials_per_ip < 1 then
    raise exception 'Trials per IP must be at least 1';
  end if;
  if p_email_hash is null then
    raise exception 'Email hash is required';
  end if;

  update public.profiles
  set full_name = p_full_name, job_role = p_job_role, onboarded_at = now()
  where id = p_user_id;

  insert into public.declarations (user_id, kind, version, ip_address, user_agent)
  select p_user_id, d ->> 'kind', d ->> 'version', p_ip, p_user_agent
  from jsonb_array_elements(p_declarations) as d
  on conflict (user_id, kind, version) do nothing;

  -- URL-friendly slug from the brand name ("Glow & Co." → "glow-co"), unique.
  v_base := trim(both '-' from left(
    trim(both '-' from regexp_replace(lower(p_workspace_name), '[^a-z0-9]+', '-', 'g')), 40));
  if v_base = '' then
    v_base := 'brand';
  end if;
  v_slug := v_base;
  while exists (select 1 from public.workspaces w where w.slug = v_slug) loop
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 5);
  end loop;

  -- The on_workspace_created trigger makes the user its owner and default workspace.
  insert into public.workspaces (name, slug, country, currency, category, created_by)
  values (p_workspace_name, v_slug, p_country, p_currency, p_category, p_user_id)
  returning id into v_workspace;

  -- One trial claim at a time (onboarding is rare), so two sign-ups can't both pass the checks.
  perform pg_advisory_xact_lock(hashtext('trial_claims'));

  if exists (select 1 from public.trial_claims c where c.email_hash = p_email_hash)
    or (p_google_hash is not null
      and exists (select 1 from public.trial_claims c where c.google_hash = p_google_hash)) then
    v_refusal := 'already_used';
  elsif p_ip_hash is not null and (
    select count(*) from public.trial_claims c
    where c.ip_hash = p_ip_hash and c.created_at > now() - interval '24 hours'
  ) >= p_max_trials_per_ip then
    v_refusal := 'ip_limit';
  end if;

  if v_refusal is null then
    insert into public.trial_claims (workspace_id, email_hash, google_hash, ip_hash)
    values (v_workspace, p_email_hash, p_google_hash, p_ip_hash);
    insert into public.credit_ledger (workspace_id, amount, type, note, created_by)
    values (v_workspace, p_trial_credits, 'trial', 'Free trial', p_user_id);
  else
    insert into public.audit_log (workspace_id, actor_id, action, details, ip_address)
    values (v_workspace, p_user_id, 'trial.refused', jsonb_build_object('reason', v_refusal), p_ip);
  end if;

  insert into public.audit_log (workspace_id, actor_id, action, details, ip_address)
  values (
    v_workspace, p_user_id, 'onboarding.completed',
    jsonb_build_object('job_role', p_job_role, 'category', p_category, 'country', p_country,
      'trial', v_refusal is null),
    p_ip
  );

  return query select v_workspace, v_refusal is null, v_refusal;
end;
$$;

comment on function public.complete_onboarding is
  'Finishes onboarding in one transaction; gives the free trial once per person and a few per IP a day. Server only (service role).';

-- Only trusted server code may call it (it adds credits).
revoke execute on function public.complete_onboarding from public, anon, authenticated;
grant execute on function public.complete_onboarding to service_role;
