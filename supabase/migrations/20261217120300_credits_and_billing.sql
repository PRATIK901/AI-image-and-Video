-- =====================================================================================
-- 4. Credits (ledger + balance view) and billing (plans, subscriptions, payments)
-- =====================================================================================
-- Billing is provider-agnostic (CLAUDE.md §6): `provider` is plain text ("razorpay",
-- "stripe", "manual", …) and provider ids are stored next to it, so a payment provider
-- can be added later without changing these tables.
-- Money is stored in the smallest currency unit (paise / cents) as integers.

create type public.credit_entry_type as enum ('topup', 'reserve', 'commit', 'refund', 'trial', 'grant');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');

-- ---------- plans ----------
-- Mirror of config/pricing.ts (the single source of truth): id = the PlanId there
-- ("starter", "growth", "agency"). Keep both in sync when prices change.

create table public.plans (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  credits_per_period integer not null check (credits_per_period >= 0),
  price_inr_paise integer not null check (price_inr_paise >= 0),
  price_usd_cents integer not null check (price_usd_cents >= 0),
  billing_interval text not null default 'month' check (billing_interval in ('month', 'year')),
  -- price / plan ids at the payment provider, e.g. {"razorpay": "plan_abc"}
  provider_plan_ids jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

-- ---------- subscriptions ----------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  plan_id text not null references public.plans (id) on delete restrict,
  status public.subscription_status not null,
  provider text not null,
  provider_subscription_id text,
  provider_customer_id text,
  currency text not null check (currency in ('INR', 'USD')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_period_end is null or current_period_start is null
    or current_period_end > current_period_start)
);

create unique index subscriptions_provider_id_idx
  on public.subscriptions (provider, provider_subscription_id)
  where provider_subscription_id is not null;
create index subscriptions_workspace_id_idx on public.subscriptions (workspace_id);
create index subscriptions_plan_id_idx on public.subscriptions (plan_id);
-- a workspace has at most one live subscription
create unique index subscriptions_one_live_idx on public.subscriptions (workspace_id)
  where status in ('trialing', 'active', 'past_due');

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ---------- payments ----------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  -- RESTRICT: a workspace with payments can't be deleted (invoices must be kept for tax)
  workspace_id uuid not null references public.workspaces (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  provider text not null,
  provider_payment_id text,
  amount_minor integer not null check (amount_minor >= 0),
  currency text not null check (currency in ('INR', 'USD')),
  status public.payment_status not null default 'pending',
  -- credits this payment adds (written to credit_ledger as a 'topup' once it succeeds)
  credits integer not null default 0 check (credits >= 0),
  description text,
  invoice_number text unique,
  -- the provider's raw webhook / API payload, for support and audits
  raw jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index payments_provider_id_idx on public.payments (provider, provider_payment_id)
  where provider_payment_id is not null;
create index payments_workspace_id_idx on public.payments (workspace_id, created_at desc);
create index payments_subscription_id_idx on public.payments (subscription_id);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------- credit_ledger: every credit change, one row each (append-only) ----------
-- amount > 0 adds credits, amount < 0 removes them. Balance = sum(amount).
--   trial   +600 free-trial credits                     topup  +N credits from a payment / plan renewal
--   grant   ±N manual correction by an admin            reserve −N held when a job starts
--   commit  closes a reservation when the job succeeds; amount = credits given back if it
--           cost less than reserved (usually 0)
--   refund  +N the reservation returned because the job failed
-- Only the service role writes here (through Postgres functions in a later migration).

create table public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  amount integer not null,
  type public.credit_entry_type not null,
  job_id uuid references public.jobs (id),
  payment_id uuid references public.payments (id),
  note text,
  -- who caused it (null for system / webhooks)
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    case type
      when 'reserve' then amount < 0
      when 'commit' then amount >= 0
      when 'grant' then amount <> 0
      else amount > 0
    end
  ),
  -- reserve / commit / refund always belong to a job
  check (type not in ('reserve', 'commit', 'refund') or job_id is not null)
);

comment on table public.credit_ledger is
  'Append-only credit history. Balance = sum(amount). Written only by the service role.';

-- fast balance: index-only sum per workspace
create index credit_ledger_workspace_idx on public.credit_ledger (workspace_id, created_at desc)
  include (amount);
create index credit_ledger_job_id_idx on public.credit_ledger (job_id);
create index credit_ledger_payment_id_idx on public.credit_ledger (payment_id);
-- a job is reserved, committed and refunded at most once (safe against repeated webhooks)
create unique index credit_ledger_one_per_job_idx on public.credit_ledger (job_id, type)
  where job_id is not null and type in ('reserve', 'commit', 'refund');
-- a payment tops up at most once; a workspace gets the free trial at most once
create unique index credit_ledger_one_topup_per_payment_idx on public.credit_ledger (payment_id)
  where payment_id is not null;
create unique index credit_ledger_one_trial_idx on public.credit_ledger (workspace_id)
  where type = 'trial';

create trigger credit_ledger_append_only
  before update or delete on public.credit_ledger
  for each row execute function public.prevent_change();

-- ---------- workspace_credit_balance view ----------
-- security_invoker: the view runs with the caller's rights, so RLS on workspaces and
-- credit_ledger still applies (a user only sees balances of their own workspaces).

create view public.workspace_credit_balance
with (security_invoker = true)
as
select
  w.id as workspace_id,
  coalesce(sum(l.amount), 0)::bigint as balance,
  -- credits currently held by running jobs (reserved, not yet committed or refunded)
  coalesce(-sum(l.amount) filter (
    where l.type = 'reserve'
      and not exists (
        select 1 from public.credit_ledger closed
        where closed.job_id = l.job_id and closed.type in ('commit', 'refund')
      )
  ), 0)::bigint as reserved,
  max(l.created_at) as last_change_at
from public.workspaces w
left join public.credit_ledger l on l.workspace_id = w.id
group by w.id;

comment on view public.workspace_credit_balance is
  'Credit balance per workspace (sum of credit_ledger). `reserved` is already subtracted from balance.';

-- ---------- Row Level Security ----------

alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.credit_ledger enable row level security;

create policy "plans: signed-in users read enabled"
  on public.plans for select to authenticated
  using (enabled);

create policy "subscriptions: members read"
  on public.subscriptions for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- payments and invoices: only owners and admins
create policy "payments: owners and admins read"
  on public.payments for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "credit_ledger: members read"
  on public.credit_ledger for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- Read-only for users; all writes go through the service role.
revoke all on public.plans, public.subscriptions, public.payments, public.credit_ledger,
  public.workspace_credit_balance from anon, authenticated;
grant select on public.plans, public.subscriptions, public.credit_ledger,
  public.workspace_credit_balance to authenticated;
-- the raw provider payload stays server-side
grant select (id, workspace_id, subscription_id, provider, provider_payment_id, amount_minor,
  currency, status, credits, description, invoice_number, paid_at, created_at, updated_at)
  on public.payments to authenticated;
