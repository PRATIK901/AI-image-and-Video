-- =====================================================================================
-- 8. Credit functions: balance, reserve, commit, refund, grant, trial check
-- =====================================================================================
-- Every credit change goes through these functions (CLAUDE.md §7.3). They run with the
-- table owner's rights (SECURITY DEFINER) and ONLY the service role may call them, i.e.
-- trusted server code in src/server/credits.ts. Users can never call them from the browser.
--
-- A paid generation moves credits in two steps (one ledger row each):
--   reserve  −200  when the job starts (fails if the balance is too low)
--   commit      0  when the job succeeds: the held credits are now spent
--   refund   +200  when the job fails instead: the held credits come back
-- A job is reserved, committed and refunded at most once (unique index on job_id + type), so
-- a webhook that arrives twice can never charge or refund twice.
--
-- Every function that changes credits first locks the workspace row, so two requests for
-- the same workspace run one after the other and can't both spend the last credits.
--
-- Errors: the message is a short code (e.g. INSUFFICIENT_CREDITS) and the detail is a
-- sentence for people. src/server/credits.ts turns them into a typed CreditError.

-- ---------- models: price of an extra hook + the first models ----------

alter table public.models
  add column credits_per_hook integer check (credits_per_hook >= 0);

comment on column public.models.credits is
  'Credits the user pays for one use: one whole ad (avatar models), one extra language for one video (lipsync models), one image set (image models).';
comment on column public.models.credits_per_hook is
  'Avatar models only: credits for one extra hook variation (a new first 5 seconds).';

-- Endpoint ids and prices checked on fal.ai on 2026-12-17. Credits = creditCosts in
-- config/pricing.ts (keep both in sync).
-- NOTE: fal marks fal-ai/flashtalk as deprecated ("no longer supported"). Pick a replacement
-- Standard presenter model before launch and switch this row in a new migration.
-- Kling LipSync bills $0.014 per input-video second, rounded up to 5 s, and takes 2–10 s
-- clips (a 20 s ad is lip-synced in parts).
insert into public.models
  (slug, name, provider, endpoint_id, type, tier, cost_usd_per_unit, unit, unit_size,
   credits, credits_per_hook, badge, description, sort_order)
values
  ('flashtalk', 'FlashTalk', 'fal', 'fal-ai/flashtalk', 'avatar', 'standard',
   0.02, 'second', 1, 200, 50, 'Fast', 'Standard AI presenter.', 10),
  ('kling-avatar-v2-standard', 'Kling AI Avatar v2 Standard', 'fal',
   'fal-ai/kling-video/ai-avatar/v2/standard', 'avatar', 'hd',
   0.0562, 'second', 1, 400, 50, 'HD', 'Sharper, more realistic AI presenter.', 20),
  ('kling-avatar-v2-pro', 'Kling AI Avatar v2 Pro', 'fal',
   'fal-ai/kling-video/ai-avatar/v2/pro', 'avatar', 'premium',
   0.115, 'second', 1, 1000, 50, 'Premium', 'Our most lifelike AI presenter.', 30),
  ('kling-lipsync', 'Kling LipSync', 'fal', 'fal-ai/kling-video/lipsync/audio-to-video',
   'lipsync', null, 0.014, 'second', 1, 50, null, null,
   'Re-voices an ad in another language, lip-synced.', 40);

-- ---------- get_balance: credits available right now ----------
-- Reserved credits are already subtracted (a reserve row is negative).

create function public.get_balance(p_workspace_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::bigint
  from public.credit_ledger
  where workspace_id = p_workspace_id;
$$;

-- ---------- has_trial_only: has this workspace only ever had free-trial credits? ----------
-- True until credits arrive that are not trial credits (a paid top-up or a positive admin
-- grant). While true, the workspace may only make Standard ads, and they are watermarked.

create function public.has_trial_only(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.credit_ledger
    where workspace_id = p_workspace_id
      and (type = 'topup' or (type = 'grant' and amount > 0))
  );
$$;

-- ---------- reserve_credits: hold credits when a job starts ----------
-- Safe to call twice for the same job with the same amount (returns the first reservation).
-- On a trial-only workspace: refuses HD / Premium jobs and marks the ad as watermarked.

create function public.reserve_credits(p_workspace_id uuid, p_amount integer, p_job_id uuid)
returns table (ledger_id uuid, balance bigint, watermark boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_job record;
  v_existing public.credit_ledger;
  v_trial boolean;
  v_balance bigint;
  v_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'INVALID_AMOUNT' using detail = 'The amount must be more than 0 credits.';
  end if;

  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  select j.workspace_id, j.ad_variant_id, m.tier as model_tier, v.tier as variant_tier
    into v_job
    from public.jobs j
    join public.models m on m.id = j.model_id
    left join public.ad_variants v on v.id = j.ad_variant_id
    where j.id = p_job_id;
  if not found or v_job.workspace_id <> p_workspace_id then
    raise exception 'JOB_NOT_FOUND' using detail = 'This job does not belong to this workspace.';
  end if;

  v_trial := public.has_trial_only(p_workspace_id);

  select * into v_existing from public.credit_ledger
    where job_id = p_job_id and type = 'reserve';
  if found then
    if v_existing.amount <> -p_amount then
      raise exception 'ALREADY_RESERVED'
        using detail = format('This job already holds %s credits.', -v_existing.amount);
    end if;
    return query select v_existing.id, public.get_balance(p_workspace_id), v_trial;
    return;
  end if;

  if v_trial and (coalesce(v_job.model_tier, 'standard') <> 'standard'
                  or coalesce(v_job.variant_tier, 'standard') <> 'standard') then
    raise exception 'TRIAL_STANDARD_ONLY'
      using detail = 'Free-trial credits can only be used for Standard ads.';
  end if;

  v_balance := public.get_balance(p_workspace_id);
  if v_balance < p_amount then
    raise exception 'INSUFFICIENT_CREDITS'
      using detail = format('This needs %s credits, but the balance is %s.', p_amount, v_balance);
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, job_id)
    values (p_workspace_id, -p_amount, 'reserve', p_job_id)
    returning id into v_id;

  update public.jobs set credits_reserved = p_amount where id = p_job_id;
  if v_trial and v_job.ad_variant_id is not null then
    update public.ad_variants set watermarked = true where id = v_job.ad_variant_id;
  end if;

  return query select v_id, v_balance - p_amount, v_trial;
end;
$$;

-- ---------- commit_credits: the job succeeded, so the held credits are spent ----------
-- Writes a 0-credit "commit" row that closes the reservation. Safe to call twice.

create function public.commit_credits(p_job_id uuid)
returns table (ledger_id uuid, balance bigint, already_committed boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_reserve public.credit_ledger;
  v_existing_id uuid;
  v_id uuid;
begin
  select * into v_reserve from public.credit_ledger where job_id = p_job_id and type = 'reserve';
  if not found then
    raise exception 'NO_RESERVATION' using detail = 'No credits were reserved for this job.';
  end if;
  perform 1 from public.workspaces where id = v_reserve.workspace_id for no key update;

  if exists (select 1 from public.credit_ledger where job_id = p_job_id and type = 'refund') then
    raise exception 'ALREADY_REFUNDED' using detail = 'This job was already refunded.';
  end if;

  select id into v_existing_id from public.credit_ledger where job_id = p_job_id and type = 'commit';
  if found then
    return query select v_existing_id, public.get_balance(v_reserve.workspace_id), true;
    return;
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, job_id)
    values (v_reserve.workspace_id, 0, 'commit', p_job_id)
    returning id into v_id;

  return query select v_id, public.get_balance(v_reserve.workspace_id), false;
end;
$$;

-- ---------- refund_credits: the job failed, so the held credits come back ----------
-- Never refunds twice: a second call returns the first refund with already_refunded = true.

create function public.refund_credits(p_job_id uuid, p_reason text)
returns table (ledger_id uuid, refunded integer, balance bigint, already_refunded boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_reserve public.credit_ledger;
  v_existing public.credit_ledger;
  v_id uuid;
begin
  select * into v_reserve from public.credit_ledger where job_id = p_job_id and type = 'reserve';
  if not found then
    raise exception 'NO_RESERVATION' using detail = 'No credits were reserved for this job.';
  end if;
  perform 1 from public.workspaces where id = v_reserve.workspace_id for no key update;

  if exists (select 1 from public.credit_ledger where job_id = p_job_id and type = 'commit') then
    raise exception 'ALREADY_COMMITTED' using detail = 'This job finished and its credits are spent.';
  end if;

  select * into v_existing from public.credit_ledger where job_id = p_job_id and type = 'refund';
  if found then
    return query select v_existing.id, v_existing.amount, public.get_balance(v_reserve.workspace_id), true;
    return;
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, job_id, note)
    values (v_reserve.workspace_id, -v_reserve.amount, 'refund', p_job_id,
            coalesce(nullif(trim(p_reason), ''), 'Job failed'))
    returning id into v_id;

  return query select v_id, -v_reserve.amount, public.get_balance(v_reserve.workspace_id), false;
end;
$$;

-- ---------- grant_credits: plan top-ups and admin grants ----------
-- topup: + credits from a payment or plan renewal. With p_payment_id it is safe to call twice
--        (one top-up per payment).
-- grant: ± credits added or removed by an admin; a note (the reason) is required, and the
--        balance may not go below 0.
-- Both are written to the audit log.

create function public.grant_credits(
  p_workspace_id uuid,
  p_amount integer,
  p_type public.credit_entry_type,
  p_note text,
  p_payment_id uuid default null
)
returns table (ledger_id uuid, balance bigint, already_granted boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_balance bigint;
  v_existing_id uuid;
  v_id uuid;
begin
  if p_type is null or p_type not in ('topup', 'grant') then
    raise exception 'INVALID_TYPE' using detail = 'Only "topup" and "grant" can be granted.';
  end if;
  if p_amount is null or p_amount = 0 or (p_type = 'topup' and p_amount < 0) then
    raise exception 'INVALID_AMOUNT'
      using detail = 'A top-up must add credits; a grant must add or remove some.';
  end if;
  if p_type = 'grant' and nullif(trim(p_note), '') is null then
    raise exception 'NOTE_REQUIRED' using detail = 'Admin grants need a reason in the note.';
  end if;
  if p_payment_id is not null and p_type <> 'topup' then
    raise exception 'INVALID_TYPE' using detail = 'Only top-ups can belong to a payment.';
  end if;

  perform 1 from public.workspaces where id = p_workspace_id for no key update;
  if not found then
    raise exception 'WORKSPACE_NOT_FOUND' using detail = 'This workspace does not exist.';
  end if;

  if p_payment_id is not null then
    perform 1 from public.payments where id = p_payment_id and workspace_id = p_workspace_id;
    if not found then
      raise exception 'PAYMENT_NOT_FOUND' using detail = 'This payment does not belong to this workspace.';
    end if;
    select id into v_existing_id from public.credit_ledger where payment_id = p_payment_id;
    if found then
      return query select v_existing_id, public.get_balance(p_workspace_id), true;
      return;
    end if;
  end if;

  v_balance := public.get_balance(p_workspace_id);
  if v_balance + p_amount < 0 then
    raise exception 'INSUFFICIENT_CREDITS'
      using detail = format('Can''t remove %s credits: the balance is %s.', -p_amount, v_balance);
  end if;

  insert into public.credit_ledger (workspace_id, amount, type, payment_id, note)
    values (p_workspace_id, p_amount, p_type, p_payment_id, nullif(trim(p_note), ''))
    returning id into v_id;

  insert into public.audit_log (workspace_id, action, target_table, target_id, details)
    values (p_workspace_id,
            case p_type when 'grant' then 'credits.granted' else 'credits.topped_up' end,
            'credit_ledger', v_id::text,
            jsonb_build_object('amount', p_amount, 'note', p_note, 'payment_id', p_payment_id));

  return query select v_id, v_balance + p_amount, false;
end;
$$;

-- ---------- Only the service role (trusted server code) may call these ----------

revoke execute on function
  public.get_balance(uuid),
  public.has_trial_only(uuid),
  public.reserve_credits(uuid, integer, uuid),
  public.commit_credits(uuid),
  public.refund_credits(uuid, text),
  public.grant_credits(uuid, integer, public.credit_entry_type, text, uuid)
from public, anon, authenticated;

grant execute on function
  public.get_balance(uuid),
  public.has_trial_only(uuid),
  public.reserve_credits(uuid, integer, uuid),
  public.commit_credits(uuid),
  public.refund_credits(uuid, text),
  public.grant_credits(uuid, integer, public.credit_entry_type, text, uuid)
to service_role;
