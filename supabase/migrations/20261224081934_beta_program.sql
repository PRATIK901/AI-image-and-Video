-- Beta program: in-app feedback, "What's new" (last entry seen), beta invite codes and
-- referrals. Bonus credits (invite codes, referrals) are 'bonus' ledger rows written only by the
-- functions below (service role). Amounts and limits come from the app (config/beta.ts) as
-- parameters, like the trial credits of complete_onboarding().

-- ---------- bonus credits never expire: count them as "still valid" when batches expire ----------
-- Same as before (20261219152500_billing.sql) with 'bonus' in the list of credits that stay.

create or replace function public.expire_credits(p_workspace_id uuid, p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lots integer;
  v_due bigint;
  v_trial_only boolean;
  v_later bigint;
  v_expire bigint;
  v_id uuid;
begin
  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  select count(*), coalesce(sum(l.amount), 0), coalesce(bool_and(l.type = 'trial'), false)
    into v_lots, v_due, v_trial_only
  from public.credit_ledger l
  where l.workspace_id = p_workspace_id
    and l.expires_at <= p_now
    and not exists (select 1 from public.credit_lot_expiries e where e.ledger_id = l.id);
  if v_lots = 0 then
    return 0;
  end if;

  select coalesce(sum(l.amount), 0) into v_later
  from public.credit_ledger l
  where l.workspace_id = p_workspace_id
    and l.amount > 0
    and l.type in ('trial', 'topup', 'grant', 'bonus')
    and (l.expires_at is null or l.expires_at > p_now);

  v_expire := least(v_due, greatest(0, public.get_balance(p_workspace_id) - v_later));

  if v_expire > 0 then
    insert into public.credit_ledger (workspace_id, amount, type, note)
    values (
      p_workspace_id, -v_expire, 'expire',
      case when v_trial_only then 'Free-trial credits expired' else 'Unused credits expired' end
    )
    returning id into v_id;

    insert into public.audit_log (workspace_id, action, target_table, target_id, details)
    values (p_workspace_id, 'credits.expired', 'credit_ledger', v_id::text,
      jsonb_build_object('amount', v_expire, 'batches', v_lots));
  end if;

  insert into public.credit_lot_expiries (ledger_id, workspace_id, expire_ledger_id)
  select l.id, p_workspace_id, v_id
  from public.credit_ledger l
  where l.workspace_id = p_workspace_id
    and l.expires_at <= p_now
    and not exists (select 1 from public.credit_lot_expiries e where e.ledger_id = l.id);

  return v_expire;
end;
$$;

-- "Your month in ads": bonus credits count as added (same as 20261219170000_emails.sql otherwise).
create or replace function public.email_monthly_usage(p_from timestamptz, p_to timestamptz)
returns table (
  workspace_id uuid,
  ads_ready integer,
  images_ready integer,
  credits_used bigint,
  credits_added bigint,
  balance bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with ads as (
    select v.workspace_id, count(*)::integer as n
    from public.ad_variants v
    where v.status = 'ready' and v.created_at >= p_from and v.created_at < p_to
    group by v.workspace_id
  ), images as (
    select s.workspace_id, count(*)::integer as n
    from public.studio_images s
    where s.status = 'ready' and s.created_at >= p_from and s.created_at < p_to
    group by s.workspace_id
  ), credits as (
    select l.workspace_id,
           greatest(0, -sum(l.amount) filter (where l.type in ('reserve', 'refund'))) as used,
           coalesce(sum(l.amount) filter (where l.type in ('trial', 'topup', 'grant', 'bonus') and l.amount > 0), 0) as added
    from public.credit_ledger l
    where l.created_at >= p_from and l.created_at < p_to
    group by l.workspace_id
  )
  select w.id,
         coalesce(a.n, 0),
         coalesce(i.n, 0),
         coalesce(c.used, 0),
         coalesce(c.added, 0),
         public.get_balance(w.id)
  from public.workspaces w
  left join ads a on a.workspace_id = w.id
  left join images i on i.workspace_id = w.id
  left join credits c on c.workspace_id = w.id
  where coalesce(a.n, 0) + coalesce(i.n, 0) > 0 or coalesce(c.used, 0) > 0;
$$;

-- ---------- What's new: the newest changelog entry each person has seen ----------

alter table public.profiles
  add column whats_new_seen text check (whats_new_seen is null or char_length(whats_new_seen) <= 80);

comment on column public.profiles.whats_new_seen is
  'Id of the newest config/changelog.ts entry this person closed in the "What''s new" popup (null = none yet).';

grant update (whats_new_seen) on public.profiles to authenticated;

-- ---------- feedback: the in-app "Send feedback" form ----------
-- Saved by the server (admin client) after its checks; users never read or write it directly.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  message text not null check (char_length(message) between 1 and 4000),
  -- the app page it was sent from, e.g. /app/ads/…
  page text check (page is null or char_length(page) <= 300),
  screenshot_key text check (
    screenshot_key is null
    or (screenshot_key like 'workspaces/' || workspace_id || '/feedback/%' and screenshot_key not like '%..%')
  ),
  user_agent text check (user_agent is null or char_length(user_agent) <= 500),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);

create index feedback_status_idx on public.feedback (status, created_at desc);
create index feedback_workspace_idx on public.feedback (workspace_id);

comment on table public.feedback is
  'Messages (and an optional screenshot) from the in-app feedback form. Server only; read in /admin/feedback.';

alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;
grant select, insert, update, delete on public.feedback to service_role;

-- ---------- invite_codes: beta invite codes that add bonus credits ----------

create table public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  -- capitals, digits and dashes, e.g. BETA-DIWALI
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9-]{3,31}$'),
  credits integer not null check (credits between 1 and 10000),
  max_uses integer not null check (max_uses between 1 and 100000),
  uses integer not null default 0 check (uses >= 0 and uses <= max_uses),
  expires_at timestamptz,
  active boolean not null default true,
  note text check (note is null or char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.invite_codes is
  'Beta invite codes (made in /admin/invites). Redeemed only by redeem_invite_code(). Server only.';

alter table public.invite_codes enable row level security;
revoke all on public.invite_codes from public, anon, authenticated;
grant select, insert, update, delete on public.invite_codes to service_role;

-- One invite code per workspace (whichever came first).
create table public.invite_redemptions (
  id uuid primary key default gen_random_uuid(),
  invite_code_id uuid not null references public.invite_codes (id) on delete cascade,
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  ledger_id uuid not null references public.credit_ledger (id),
  created_at timestamptz not null default now()
);

create index invite_redemptions_code_idx on public.invite_redemptions (invite_code_id);

comment on table public.invite_redemptions is
  'Which workspace used which invite code (one per workspace). Server only.';

alter table public.invite_redemptions enable row level security;
revoke all on public.invite_redemptions from public, anon, authenticated;
grant select, insert, update, delete on public.invite_redemptions to service_role;

-- ---------- referral_codes / referrals ----------

create table public.referral_codes (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{6,16}$'),
  created_at timestamptz not null default now()
);

comment on table public.referral_codes is
  'Each workspace''s referral link code (/r/<code>), made by ensure_referral_code(). Server only.';

alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from public, anon, authenticated;
grant select, insert, update, delete on public.referral_codes to service_role;

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_workspace_id uuid not null references public.workspaces (id) on delete cascade,
  -- a workspace can be referred once
  referred_workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  referred_user_id uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'rewarded', 'refused')),
  -- why no reward (e.g. the referrer reached the limit)
  refusal text check (refusal is null or char_length(refusal) <= 200),
  referrer_ledger_id uuid references public.credit_ledger (id),
  referred_ledger_id uuid references public.credit_ledger (id),
  rewarded_at timestamptz,
  created_at timestamptz not null default now(),
  check (referrer_workspace_id <> referred_workspace_id)
);

create index referrals_referrer_idx on public.referrals (referrer_workspace_id, status);

comment on table public.referrals is
  'A friend who signed up with a referral link; both workspaces get bonus credits after the friend''s first finished ad (reward_referral). Server only.';

alter table public.referrals enable row level security;
revoke all on public.referrals from public, anon, authenticated;
grant select, insert, update, delete on public.referrals to service_role;

-- ---------- redeem_invite_code: adds an invite code's credits, once per workspace ----------

create function public.redeem_invite_code(p_workspace_id uuid, p_user_id uuid, p_code text)
returns table (credits integer, balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_code public.invite_codes;
  v_ledger uuid;
begin
  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  select * into v_code from public.invite_codes
  where code = upper(trim(coalesce(p_code, '')))
  for update;
  if not found or not v_code.active then
    raise exception 'INVITE_NOT_FOUND' using detail = 'This invite code doesn''t exist.';
  end if;
  if v_code.expires_at is not null and v_code.expires_at <= now() then
    raise exception 'INVITE_EXPIRED' using detail = 'This invite code has expired.';
  end if;
  if exists (select 1 from public.invite_redemptions where workspace_id = p_workspace_id) then
    raise exception 'INVITE_ALREADY_REDEEMED' using detail = 'This workspace already used an invite code.';
  end if;
  if v_code.uses >= v_code.max_uses then
    raise exception 'INVITE_USED_UP' using detail = 'This invite code has been used up.';
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, note, created_by)
  values (p_workspace_id, v_code.credits, 'bonus', 'Invite code ' || v_code.code, p_user_id)
  returning id into v_ledger;

  insert into public.invite_redemptions (invite_code_id, workspace_id, user_id, ledger_id)
  values (v_code.id, p_workspace_id, p_user_id, v_ledger);

  update public.invite_codes set uses = uses + 1 where id = v_code.id;

  insert into public.audit_log (workspace_id, actor_id, action, target_table, target_id, details)
  values (p_workspace_id, p_user_id, 'credits.invite_redeemed', 'invite_codes', v_code.id::text,
    jsonb_build_object('code', v_code.code, 'amount', v_code.credits));

  return query select v_code.credits, public.get_balance(p_workspace_id);
end;
$$;

-- ---------- ensure_referral_code: the workspace's code (keeps the first one) ----------
-- The app passes a random candidate; a clash with another workspace's code raises
-- unique_violation and the app tries another.

create function public.ensure_referral_code(p_workspace_id uuid, p_candidate text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  insert into public.referral_codes (workspace_id, code)
  values (p_workspace_id, p_candidate)
  on conflict (workspace_id) do nothing;
  select code into v_code from public.referral_codes where workspace_id = p_workspace_id;
  return v_code;
end;
$$;

-- ---------- record_referral: a new workspace came through a referral link ----------
-- Only for a new person (the workspace got the free trial) who isn't a member of the
-- referrer's workspace. Returns 'recorded', or why not ('unknown_code', 'not_new', 'self',
-- 'already').

create function public.record_referral(p_code text, p_referred_workspace_id uuid, p_referred_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_referrer uuid;
begin
  select workspace_id into v_referrer from public.referral_codes
  where code = lower(trim(coalesce(p_code, '')));
  if not found then
    return 'unknown_code';
  end if;
  if v_referrer = p_referred_workspace_id
     or exists (select 1 from public.workspace_members
                where workspace_id = v_referrer and user_id = p_referred_user_id) then
    return 'self';
  end if;
  if not exists (select 1 from public.credit_ledger
                 where workspace_id = p_referred_workspace_id and type = 'trial') then
    return 'not_new';
  end if;

  insert into public.referrals (referrer_workspace_id, referred_workspace_id, referred_user_id)
  values (v_referrer, p_referred_workspace_id, p_referred_user_id)
  on conflict (referred_workspace_id) do nothing;
  if not found then
    return 'already';
  end if;
  return 'recorded';
end;
$$;

-- ---------- reward_referral: both get bonus credits after the friend's first finished ad ----------
-- Called whenever an ad of the referred workspace ends (safe to call many times: only a
-- pending referral with a finished ad is rewarded, once). A referrer gets at most p_max_rewards
-- rewards; after that the friend still gets theirs. Returns true when it rewarded now.

create function public.reward_referral(p_referred_workspace_id uuid, p_credits integer, p_max_rewards integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_referral public.referrals;
  v_rewarded integer;
  v_referrer_ledger uuid;
  v_referred_ledger uuid;
begin
  if p_credits is null or p_credits < 1 or p_credits > 10000 then
    raise exception 'INVALID_AMOUNT' using detail = 'The referral reward must be 1 to 10,000 credits.';
  end if;

  select * into v_referral from public.referrals
  where referred_workspace_id = p_referred_workspace_id and status = 'pending'
  for update;
  if not found then
    return false;
  end if;
  if not exists (select 1 from public.ad_variants
                 where workspace_id = p_referred_workspace_id and status = 'ready') then
    return false;
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, note)
  values (p_referred_workspace_id, p_credits, 'bonus', 'Referral bonus: welcome gift for your first ad')
  returning id into v_referred_ledger;

  -- lock the referrer's workspace so two friends finishing at once can't pass the limit
  perform 1 from public.workspaces where id = v_referral.referrer_workspace_id for no key update;
  select count(*) into v_rewarded from public.referrals
  where referrer_workspace_id = v_referral.referrer_workspace_id
    and referrer_ledger_id is not null;

  if v_rewarded < p_max_rewards then
    insert into public.credit_ledger (workspace_id, amount, type, note)
    values (v_referral.referrer_workspace_id, p_credits, 'bonus', 'Referral bonus: a friend made their first ad')
    returning id into v_referrer_ledger;
  end if;

  update public.referrals
  set status = 'rewarded',
      rewarded_at = now(),
      referred_ledger_id = v_referred_ledger,
      referrer_ledger_id = v_referrer_ledger,
      refusal = case when v_referrer_ledger is null then 'The referrer reached the referral limit.' end
  where id = v_referral.id;

  insert into public.audit_log (workspace_id, action, target_table, target_id, details)
  values (v_referral.referrer_workspace_id, 'credits.referral_rewarded', 'referrals', v_referral.id::text,
    jsonb_build_object('amount', p_credits, 'referrer_rewarded', v_referrer_ledger is not null));

  return true;
end;
$$;

revoke execute on function
  public.redeem_invite_code(uuid, uuid, text),
  public.ensure_referral_code(uuid, text),
  public.record_referral(text, uuid, uuid),
  public.reward_referral(uuid, integer, integer)
from public, anon, authenticated;

grant execute on function
  public.redeem_invite_code(uuid, uuid, text),
  public.ensure_referral_code(uuid, text),
  public.record_referral(text, uuid, uuid),
  public.reward_referral(uuid, integer, integer)
to service_role;
