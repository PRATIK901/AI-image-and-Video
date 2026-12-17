-- =====================================================================================
-- 6. Onboarding: profile details + one function that finishes sign-up atomically
-- =====================================================================================
-- After the first login the user fills in 3 quick steps (name / brand / role, country /
-- category, declarations). The server then calls complete_onboarding(), which in ONE
-- transaction: saves the profile, stores the declarations, creates the workspace (the user
-- becomes its owner) and adds the free-trial credits to the ledger.

create type public.job_role as enum ('brand_owner', 'marketer', 'agency');

alter table public.profiles
  add column job_role public.job_role,
  -- set once onboarding is finished; the app sends users without it to /onboarding
  add column onboarded_at timestamptz;

alter table public.workspaces
  -- main product category, e.g. 'beauty_skincare' (ids from config/onboarding.ts)
  add column category text check (category ~ '^[a-z_]+$');

-- Users may edit only these profile columns. email and onboarded_at are set by the server,
-- so nobody can skip the declarations by marking themselves as onboarded.
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, default_workspace_id, job_role) on public.profiles to authenticated;

create or replace function public.complete_onboarding(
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
  p_ip inet default null,
  p_user_agent text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles%rowtype;
  v_base text;
  v_slug text;
  v_workspace uuid;
begin
  -- Lock the profile row: if the form is sent twice at once, the second call waits here.
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'No profile for user %', p_user_id;
  end if;

  -- Already finished (e.g. a double click): return the existing workspace, change nothing.
  if v_profile.onboarded_at is not null then
    return v_profile.default_workspace_id;
  end if;

  if jsonb_typeof(p_declarations) <> 'array' or jsonb_array_length(p_declarations) = 0 then
    raise exception 'At least one declaration must be accepted';
  end if;
  if p_trial_credits is null or p_trial_credits <= 0 then
    raise exception 'Trial credits must be positive';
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
  while exists (select 1 from public.workspaces where slug = v_slug) loop
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 5);
  end loop;

  -- The on_workspace_created trigger makes the user its owner and default workspace.
  insert into public.workspaces (name, slug, country, currency, category, created_by)
  values (p_workspace_name, v_slug, p_country, p_currency, p_category, p_user_id)
  returning id into v_workspace;

  insert into public.credit_ledger (workspace_id, amount, type, note, created_by)
  values (v_workspace, p_trial_credits, 'trial', 'Free trial', p_user_id);

  insert into public.audit_log (workspace_id, actor_id, action, details, ip_address)
  values (
    v_workspace, p_user_id, 'onboarding.completed',
    jsonb_build_object('job_role', p_job_role, 'category', p_category, 'country', p_country),
    p_ip
  );

  return v_workspace;
end;
$$;

comment on function public.complete_onboarding is
  'Finishes onboarding in one transaction. Called only by the server (service role).';

-- Only trusted server code may call it (it adds credits).
revoke execute on function public.complete_onboarding from public, anon, authenticated;
grant execute on function public.complete_onboarding to service_role;
