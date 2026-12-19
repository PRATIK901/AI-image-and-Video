-- =====================================================================================
-- Billing (part 2 of 2): credits that expire, paid plans and top-ups, cancelling, renewals
-- =====================================================================================
-- Provider-agnostic: the server records what a payment provider (today: "manual", i.e. the
-- admin after a UPI payment; later a real provider's webhook) says was paid. Code:
-- src/server/billing/. Rules (also in config/pricing.ts → creditValidity):
--
--   free-trial credits   expire 14 days after they were given (set here by a trigger)
--   plan credits         last their billing month + 1 more month (unused credits roll over
--                        once); the server passes expires_at = period end + 1 month
--   top-up packs         last 12 months (passed by the server)
--   bonus (admin grant)  never expire
--
-- Spending always uses the credits that expire first. When a batch expires, only its unused
-- part is taken off, as one 'expire' row in the ledger (the ledger stays append-only).

-- ---------- credit_ledger: when a batch of credits expires ----------

alter table public.credit_ledger add column expires_at timestamptz;

comment on column public.credit_ledger.expires_at is
  'When the unused part of these credits expires (trial / topup / positive grant rows only). Null = never.';

-- 'expire' rows take credits away (the old check said every other type must add).
alter table public.credit_ledger drop constraint credit_ledger_check;
alter table public.credit_ledger add constraint credit_ledger_amount_check check (
  case type
    when 'reserve' then amount < 0
    when 'commit' then amount >= 0
    when 'grant' then amount <> 0
    when 'expire' then amount < 0
    else amount > 0
  end
);
alter table public.credit_ledger add constraint credit_ledger_expires_check check (
  expires_at is null or (type in ('trial', 'topup', 'grant') and amount > 0)
);

create index credit_ledger_expires_idx on public.credit_ledger (expires_at)
  where expires_at is not null;

-- Free-trial credits expire 14 days after they were given (config/pricing.ts
-- creditValidity.trialDays: change both). complete_onboarding() doesn't need to know.
create function public.set_trial_credit_expiry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type = 'trial' and new.expires_at is null then
    new.expires_at := coalesce(new.created_at, now()) + interval '14 days';
  end if;
  return new;
end;
$$;

create trigger credit_ledger_trial_expiry
  before insert on public.credit_ledger
  for each row execute function public.set_trial_credit_expiry();

-- ---------- credit_lot_expiries: which batches have been handled ----------
-- One row per batch whose expiry date has passed and was processed by expire_credits()
-- (expire_ledger_id = its 'expire' row, or null when nothing of it was left).

create table public.credit_lot_expiries (
  ledger_id uuid primary key references public.credit_ledger (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  expire_ledger_id uuid references public.credit_ledger (id) on delete cascade,
  processed_at timestamptz not null default now()
);

create index credit_lot_expiries_workspace_idx on public.credit_lot_expiries (workspace_id);
create index credit_lot_expiries_expire_idx on public.credit_lot_expiries (expire_ledger_id);

comment on table public.credit_lot_expiries is
  'Credit batches whose expiry was processed by expire_credits(). Server only.';

alter table public.credit_lot_expiries enable row level security;
revoke all on public.credit_lot_expiries from public, anon, authenticated;
grant select, insert, update, delete on public.credit_lot_expiries to service_role;

-- ---------- expire_credits: take off the unused part of batches that ran out ----------
-- Spending uses the soonest-expiring credits first, so the unused part of the batches due now
-- is: balance − (all credits that are still valid after p_now), but never more than the
-- batches themselves and never below 0. Credits held by running jobs are already out of the
-- balance. Safe to run again: each batch is handled once (credit_lot_expiries).

create function public.expire_credits(p_workspace_id uuid, p_now timestamptz default now())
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
    and l.type in ('trial', 'topup', 'grant')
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

-- Every workspace with batches due (the daily cron, /api/cron/billing).
create function public.expire_due_credits(p_now timestamptz default now())
returns table (workspace_id uuid, expired integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_workspace uuid;
begin
  for v_workspace in
    select distinct l.workspace_id
    from public.credit_ledger l
    where l.expires_at <= p_now
      and not exists (select 1 from public.credit_lot_expiries e where e.ledger_id = l.id)
  loop
    return query select v_workspace, public.expire_credits(v_workspace, p_now);
  end loop;
end;
$$;

-- ---------- record_plan_payment: a plan was paid (new, renewed or changed) ----------
-- In one transaction: expires due credits, starts or updates the workspace's live
-- subscription, saves the payment and adds the plan's credits (with their expiry). The same
-- provider payment id is recorded only once (a webhook sent twice, a double click).

create function public.record_plan_payment(
  p_workspace_id uuid,
  p_plan_id text,
  p_provider text,
  -- the provider's payment id; for "manual": the UPI / bank reference (UTR)
  p_provider_payment_id text,
  p_provider_subscription_id text,
  p_amount_minor integer,
  p_currency text,
  p_credits integer,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_credits_expire_at timestamptz,
  p_note text,
  p_actor uuid default null
)
returns table (
  subscription_id uuid, payment_id uuid, ledger_id uuid, balance bigint, already_recorded boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_sub uuid;
  v_pay uuid;
  v_led uuid;
  v_pay_workspace uuid;
begin
  if nullif(trim(p_provider_payment_id), '') is null then
    raise exception 'PAYMENT_REFERENCE_REQUIRED' using detail = 'Every payment needs its reference.';
  end if;
  if p_credits is null or p_credits <= 0 or p_amount_minor is null or p_amount_minor < 0 then
    raise exception 'INVALID_AMOUNT' using detail = 'A plan payment must add credits.';
  end if;
  if p_period_end is null or p_period_start is null or p_period_end <= p_period_start
    or p_credits_expire_at is null or p_credits_expire_at < p_period_end then
    raise exception 'INVALID_PERIOD'
      using detail = 'The period must end after it starts, and credits must last at least that long.';
  end if;
  perform 1 from public.plans where id = p_plan_id;
  if not found then
    raise exception 'PLAN_NOT_FOUND' using detail = 'This plan does not exist.';
  end if;

  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  -- The same payment again: change nothing.
  select p.id, p.subscription_id, p.workspace_id into v_pay, v_sub, v_pay_workspace
  from public.payments p
  where p.provider = p_provider and p.provider_payment_id = trim(p_provider_payment_id);
  if found then
    if v_pay_workspace <> p_workspace_id then
      raise exception 'PAYMENT_REFERENCE_USED'
        using detail = 'This payment reference was already recorded for another workspace.';
    end if;
    return query select v_sub, v_pay,
      (select l.id from public.credit_ledger l where l.payment_id = v_pay),
      public.get_balance(p_workspace_id), true;
    return;
  end if;

  -- Old batches that ran out go first, so the new credits are counted cleanly.
  perform public.expire_credits(p_workspace_id);

  select s.id into v_sub
  from public.subscriptions s
  where s.workspace_id = p_workspace_id and s.status in ('trialing', 'active', 'past_due')
  for update;

  if found then
    update public.subscriptions
    set plan_id = p_plan_id,
        provider = p_provider,
        provider_subscription_id = coalesce(p_provider_subscription_id, provider_subscription_id),
        status = 'active',
        currency = p_currency,
        current_period_start = p_period_start,
        current_period_end = p_period_end,
        cancel_at_period_end = false,
        canceled_at = null
    where id = v_sub;
  else
    insert into public.subscriptions (workspace_id, plan_id, status, provider,
      provider_subscription_id, currency, current_period_start, current_period_end)
    values (p_workspace_id, p_plan_id, 'active', p_provider, p_provider_subscription_id,
      p_currency, p_period_start, p_period_end)
    returning id into v_sub;
  end if;

  insert into public.payments (workspace_id, subscription_id, provider, provider_payment_id,
    amount_minor, currency, status, credits, description, paid_at)
  values (p_workspace_id, v_sub, p_provider, trim(p_provider_payment_id), p_amount_minor,
    p_currency, 'succeeded', p_credits, nullif(trim(p_note), ''), now())
  returning id into v_pay;

  insert into public.credit_ledger (workspace_id, amount, type, payment_id, note, created_by,
    expires_at)
  values (p_workspace_id, p_credits, 'topup', v_pay, nullif(trim(p_note), ''), p_actor,
    p_credits_expire_at)
  returning id into v_led;

  insert into public.audit_log (workspace_id, actor_id, action, target_table, target_id, details)
  values (p_workspace_id, p_actor, 'billing.plan_paid', 'payments', v_pay::text,
    jsonb_build_object('plan', p_plan_id, 'credits', p_credits, 'amount_minor', p_amount_minor,
      'currency', p_currency, 'provider', p_provider, 'period_end', p_period_end));

  return query select v_sub, v_pay, v_led, public.get_balance(p_workspace_id), false;
end;
$$;

-- ---------- record_topup_payment: a top-up pack was paid ----------

create function public.record_topup_payment(
  p_workspace_id uuid,
  p_provider text,
  p_provider_payment_id text,
  p_amount_minor integer,
  p_currency text,
  p_credits integer,
  p_credits_expire_at timestamptz,
  p_note text,
  p_actor uuid default null
)
returns table (payment_id uuid, ledger_id uuid, balance bigint, already_recorded boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_pay uuid;
  v_led uuid;
  v_pay_workspace uuid;
begin
  if nullif(trim(p_provider_payment_id), '') is null then
    raise exception 'PAYMENT_REFERENCE_REQUIRED' using detail = 'Every payment needs its reference.';
  end if;
  if p_credits is null or p_credits <= 0 or p_amount_minor is null or p_amount_minor < 0 then
    raise exception 'INVALID_AMOUNT' using detail = 'A top-up must add credits.';
  end if;
  if p_credits_expire_at is null or p_credits_expire_at <= now() then
    raise exception 'INVALID_PERIOD' using detail = 'Top-up credits must expire in the future.';
  end if;

  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  select p.id, p.workspace_id into v_pay, v_pay_workspace
  from public.payments p
  where p.provider = p_provider and p.provider_payment_id = trim(p_provider_payment_id);
  if found then
    if v_pay_workspace <> p_workspace_id then
      raise exception 'PAYMENT_REFERENCE_USED'
        using detail = 'This payment reference was already recorded for another workspace.';
    end if;
    return query select v_pay,
      (select l.id from public.credit_ledger l where l.payment_id = v_pay),
      public.get_balance(p_workspace_id), true;
    return;
  end if;

  perform public.expire_credits(p_workspace_id);

  insert into public.payments (workspace_id, provider, provider_payment_id, amount_minor,
    currency, status, credits, description, paid_at)
  values (p_workspace_id, p_provider, trim(p_provider_payment_id), p_amount_minor, p_currency,
    'succeeded', p_credits, nullif(trim(p_note), ''), now())
  returning id into v_pay;

  insert into public.credit_ledger (workspace_id, amount, type, payment_id, note, created_by,
    expires_at)
  values (p_workspace_id, p_credits, 'topup', v_pay, nullif(trim(p_note), ''), p_actor,
    p_credits_expire_at)
  returning id into v_led;

  insert into public.audit_log (workspace_id, actor_id, action, target_table, target_id, details)
  values (p_workspace_id, p_actor, 'billing.topup_paid', 'payments', v_pay::text,
    jsonb_build_object('credits', p_credits, 'amount_minor', p_amount_minor,
      'currency', p_currency, 'provider', p_provider));

  return query select v_pay, v_led, public.get_balance(p_workspace_id), false;
end;
$$;

-- ---------- cancel_subscription: stop at the end of the period, or now ----------
-- Credits already given keep their expiry dates (they can still be used).

create function public.cancel_subscription(
  p_workspace_id uuid,
  p_immediately boolean,
  p_actor uuid default null
)
returns table (
  subscription_id uuid,
  status public.subscription_status,
  current_period_end timestamptz,
  cancel_at_period_end boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_sub public.subscriptions%rowtype;
begin
  select * into v_sub
  from public.subscriptions s
  where s.workspace_id = p_workspace_id and s.status in ('trialing', 'active', 'past_due')
  for update;
  if not found then
    raise exception 'NO_SUBSCRIPTION' using detail = 'This workspace has no plan to cancel.';
  end if;

  if p_immediately then
    update public.subscriptions
    set status = 'canceled', canceled_at = now(), cancel_at_period_end = false,
        current_period_end = least(current_period_end, now())
    where id = v_sub.id
    returning * into v_sub;
  else
    update public.subscriptions
    set cancel_at_period_end = true, canceled_at = now()
    where id = v_sub.id
    returning * into v_sub;
  end if;

  insert into public.audit_log (workspace_id, actor_id, action, target_table, target_id, details)
  values (p_workspace_id, p_actor, 'billing.plan_canceled', 'subscriptions', v_sub.id::text,
    jsonb_build_object('immediately', p_immediately, 'plan', v_sub.plan_id));

  return query select v_sub.id, v_sub.status, v_sub.current_period_end, v_sub.cancel_at_period_end;
end;
$$;

-- ---------- close_ended_subscriptions: plans whose month is over (daily cron) ----------
--   cancelled at period end   → 'canceled'
--   not renewed               → 'past_due' (waiting for the next payment)
--   past due longer than the grace days → 'expired'
-- Renewing (record_plan_payment) makes a past-due plan 'active' again.

create function public.close_ended_subscriptions(
  p_grace_days integer,
  p_now timestamptz default now()
)
returns table (subscription_id uuid, workspace_id uuid, status public.subscription_status)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_grace_days is null or p_grace_days < 0 then
    raise exception 'INVALID_PERIOD' using detail = 'Grace days must be 0 or more.';
  end if;

  return query
  with canceled as (
    update public.subscriptions s
    set status = 'canceled', cancel_at_period_end = false
    where s.status in ('trialing', 'active', 'past_due')
      and s.cancel_at_period_end and s.current_period_end <= p_now
    returning s.id, s.workspace_id, s.status
  ), lapsed as (
    update public.subscriptions s
    set status = 'expired'
    where s.status = 'past_due' and not s.cancel_at_period_end
      and s.current_period_end + make_interval(days => p_grace_days) <= p_now
    returning s.id, s.workspace_id, s.status
  ), unpaid as (
    update public.subscriptions s
    set status = 'past_due'
    where s.status in ('trialing', 'active') and not s.cancel_at_period_end
      and s.current_period_end <= p_now
    returning s.id, s.workspace_id, s.status
  ), changed as (
    select * from canceled union all select * from lapsed union all select * from unpaid
  ), logged as (
    insert into public.audit_log (workspace_id, action, target_table, target_id, details)
    select c.workspace_id, 'billing.plan_' || c.status::text, 'subscriptions', c.id::text, '{}'::jsonb
    from changed c
    returning 1
  )
  select c.id, c.workspace_id, c.status from changed c;
end;
$$;

-- ---------- Only trusted server code (service role) may call these ----------

revoke execute on function
  public.expire_credits(uuid, timestamptz),
  public.expire_due_credits(timestamptz),
  public.record_plan_payment(uuid, text, text, text, text, integer, text, integer, timestamptz,
    timestamptz, timestamptz, text, uuid),
  public.record_topup_payment(uuid, text, text, integer, text, integer, timestamptz, text, uuid),
  public.cancel_subscription(uuid, boolean, uuid),
  public.close_ended_subscriptions(integer, timestamptz),
  public.set_trial_credit_expiry()
from public, anon, authenticated;

grant execute on function
  public.expire_credits(uuid, timestamptz),
  public.expire_due_credits(timestamptz),
  public.record_plan_payment(uuid, text, text, text, text, integer, text, integer, timestamptz,
    timestamptz, timestamptz, text, uuid),
  public.record_topup_payment(uuid, text, text, integer, text, integer, timestamptz, text, uuid),
  public.cancel_subscription(uuid, boolean, uuid),
  public.close_ended_subscriptions(integer, timestamptz)
to service_role;
