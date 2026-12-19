-- Emails (Prompt 39): who wants which emails, and an outbox so sending is queue-safe.
--
-- email_preferences: one row per person (missing row = every switch on). Account emails
--   (sign-in codes, welcome, plan / payment) always go out and have no switch.
-- email_outbox: every email we send is one row first. `dedupe_key` is unique, so a webhook or
--   cron that runs twice queues it once. The app sends right after the request (after()); the
--   cron sends what is still waiting and retries failures (claim_email / finish_email). Server
--   only: it holds email addresses.

-- ---------- email_preferences ----------

create table public.email_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- "Your ad is ready" / "Your ad needs a retry"
  ad_updates boolean not null default true,
  -- "You're running low on credits"
  credit_alerts boolean not null default true,
  -- "Your month in ads" (1st of the month)
  monthly_summary boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger email_preferences_updated_at
  before update on public.email_preferences
  for each row execute function public.set_updated_at();

alter table public.email_preferences enable row level security;

create policy "email_preferences: read own"
  on public.email_preferences for select to authenticated
  using (user_id = (select auth.uid()));
create policy "email_preferences: add own"
  on public.email_preferences for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "email_preferences: change own"
  on public.email_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.email_preferences from public, anon, authenticated;
grant select on public.email_preferences to authenticated;
grant insert (user_id, ad_updates, credit_alerts, monthly_summary) on public.email_preferences to authenticated;
grant update (ad_updates, credit_alerts, monthly_summary) on public.email_preferences to authenticated;
grant select, insert, update, delete on public.email_preferences to service_role;

-- ---------- email_outbox ----------

create type public.email_status as enum ('pending', 'sending', 'sent', 'failed', 'skipped');

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  -- e.g. "welcome:<user id>", "plan-activated:<payment id>": the same key is queued once
  dedupe_key text not null unique check (char_length(dedupe_key) between 1 and 200),
  -- a template name from src/emails (e.g. "ad-ready")
  template text not null check (template ~ '^[a-z][a-z0-9-]{1,40}$'),
  to_email text not null check (char_length(to_email) between 3 and 320),
  user_id uuid references public.profiles (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  -- what the template shows (names, numbers, links): rendered when it is sent
  props jsonb not null default '{}'::jsonb,
  status public.email_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  -- Resend's message id once sent
  provider_message_id text,
  -- not before this time (retries wait a little longer each time)
  send_after timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index email_outbox_due_idx on public.email_outbox (send_after)
  where status in ('pending', 'sending', 'failed');
create index email_outbox_user_idx on public.email_outbox (user_id);
create index email_outbox_workspace_idx on public.email_outbox (workspace_id);

create trigger email_outbox_updated_at
  before update on public.email_outbox
  for each row execute function public.set_updated_at();

alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from public, anon, authenticated;
grant select, insert, update, delete on public.email_outbox to service_role;

-- ---------- claim_email: take one email to send (one sender at a time) ----------
-- Pending or failed rows whose time has come, or rows stuck in "sending" for 15 minutes (the
-- sender died). Returns nothing when another sender has it, it was sent, or it ran out of tries.

create function public.claim_email(p_id uuid, p_max_attempts integer default 5)
returns setof public.email_outbox
language sql
security definer
set search_path = ''
as $$
  update public.email_outbox
  set status = 'sending', attempts = attempts + 1, last_error = null
  where id = p_id
    and attempts < p_max_attempts
    and send_after <= now()
    and (status in ('pending', 'failed')
         or (status = 'sending' and updated_at < now() - interval '15 minutes'))
  returning *;
$$;

-- ---------- finish_email: how sending went ----------
-- failed → tried again later (10 minutes × tries so far).

create function public.finish_email(
  p_id uuid,
  p_status public.email_status,
  p_message_id text default null,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('sent', 'failed', 'skipped') then
    raise exception 'INVALID_STATUS' using detail = 'An email ends as sent, failed or skipped.';
  end if;
  update public.email_outbox
  set status = p_status,
      provider_message_id = coalesce(p_message_id, provider_message_id),
      last_error = left(p_error, 1000),
      sent_at = case when p_status = 'sent' then now() else sent_at end,
      send_after = case when p_status = 'failed'
                        then now() + make_interval(mins => 10 * greatest(attempts, 1))
                        else send_after end
  where id = p_id and status = 'sending';
end;
$$;

-- ---------- due_emails: what the cron should send now ----------

create function public.due_emails(p_limit integer default 50, p_max_attempts integer default 5)
returns table (id uuid)
language sql
security definer
set search_path = ''
as $$
  select o.id
  from public.email_outbox o
  where o.send_after <= now()
    and o.attempts < p_max_attempts
    and o.created_at > now() - interval '3 days'
    and (o.status in ('pending', 'failed')
         or (o.status = 'sending' and o.updated_at < now() - interval '15 minutes'))
  order by o.send_after
  limit greatest(1, least(p_limit, 500));
$$;

-- ---------- email_monthly_usage: the numbers of "Your month in ads" ----------
-- Workspaces that made something between p_from and p_to (finished ads and images, credits
-- used = held minus refunded), with their balance now.

create function public.email_monthly_usage(p_from timestamptz, p_to timestamptz)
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
           coalesce(sum(l.amount) filter (where l.type in ('trial', 'topup', 'grant') and l.amount > 0), 0) as added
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

revoke execute on function
  public.claim_email(uuid, integer),
  public.finish_email(uuid, public.email_status, text, text),
  public.due_emails(integer, integer),
  public.email_monthly_usage(timestamptz, timestamptz)
from public, anon, authenticated;

grant execute on function
  public.claim_email(uuid, integer),
  public.finish_email(uuid, public.email_status, text, text),
  public.due_emails(integer, integer),
  public.email_monthly_usage(timestamptz, timestamptz)
to service_role;
