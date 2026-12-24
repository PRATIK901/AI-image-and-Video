import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import type { AnalyticsEvents } from "@config/analytics";
import { renewalGraceDays } from "@config/billing";
import { getPlan, type PlanId } from "@config/pricing";
import type { Currency } from "@config/site";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { track } from "@/server/analytics";
import { notifyPlanActivated } from "@/server/notifications";

// What every payment provider writes, through Postgres functions (all in one transaction,
// service role only; supabase/migrations/20261219152500_billing.sql). Never insert into
// payments, subscriptions or credit_ledger any other way.

export const billingErrorCodes = [
  "PAYMENT_REFERENCE_REQUIRED",
  "PAYMENT_REFERENCE_USED",
  "INVALID_AMOUNT",
  "INVALID_PERIOD",
  "PLAN_NOT_FOUND",
  "WORKSPACE_NOT_FOUND",
  "NO_SUBSCRIPTION",
] as const;

export type BillingErrorCode = (typeof billingErrorCodes)[number] | "UNKNOWN";

/** A billing function said no. `message` is a sentence for people. */
export class BillingError extends Error {
  constructor(
    readonly code: BillingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BillingError";
  }
}

function fail(error: PostgrestError): never {
  const code = billingErrorCodes.find((known) => known === error.message);
  throw code
    ? new BillingError(code, error.details || code)
    : new BillingError("UNKNOWN", error.message);
}

const db = () => createSupabaseAdminClient();

/**
 * Copies a plan from config/pricing.ts (the single source of truth) into the plans table,
 * which subscriptions point to. Runs before every plan payment, so the table always matches.
 */
async function syncPlan(planId: PlanId) {
  const plan = getPlan(planId);
  const { error } = await db()
    .from("plans")
    .upsert({
      id: plan.id,
      name: plan.name,
      credits_per_period: plan.credits,
      price_inr_paise: Math.round(plan.price.INR * 100),
      price_usd_cents: Math.round(plan.price.USD * 100),
      billing_interval: "month",
      enabled: true,
    });
  if (error) fail(error);
}

/** The workspace's live plan (active / payment due), or null. */
export async function getLiveSubscription(workspaceId: string) {
  const { data, error } = await db()
    .from("subscriptions")
    .select("id, plan_id, status, current_period_start, current_period_end, cancel_at_period_end")
    .eq("workspace_id", workspaceId)
    .in("status", ["trialing", "active", "past_due"])
    .maybeSingle();
  if (error) fail(error);
  return data;
}

export type PlanPayment = {
  workspaceId: string;
  planId: PlanId;
  provider: string;
  /** The provider's payment id (for "manual": the UPI / bank reference). Recorded once. */
  reference: string;
  providerSubscriptionId?: string | null;
  amountMinor: number;
  currency: Currency;
  periodStart: Date;
  periodEnd: Date;
  creditsExpireAt: Date;
  note: string;
  actorId?: string | null;
};

/** A plan was paid: (re)starts the plan's month and adds its credits. */
export async function recordPlanPayment(payment: PlanPayment) {
  await syncPlan(payment.planId);
  const { data, error } = await db()
    .rpc("record_plan_payment", {
      p_workspace_id: payment.workspaceId,
      p_plan_id: payment.planId,
      p_provider: payment.provider,
      p_provider_payment_id: payment.reference,
      // null = keep the one saved (the generated types only say string)
      p_provider_subscription_id: (payment.providerSubscriptionId ?? null) as string,
      p_amount_minor: payment.amountMinor,
      p_currency: payment.currency,
      p_credits: getPlan(payment.planId).credits,
      p_period_start: payment.periodStart.toISOString(),
      p_period_end: payment.periodEnd.toISOString(),
      p_credits_expire_at: payment.creditsExpireAt.toISOString(),
      p_note: payment.note,
      p_actor: (payment.actorId ?? null) as string,
    })
    .single();
  if (error) fail(error);
  if (!data.already_recorded) {
    // "Your plan is active" to the owners (queued; never throws)
    await notifyPlanActivated({
      workspaceId: payment.workspaceId,
      paymentId: data.payment_id,
      planId: payment.planId,
      periodEnd: payment.periodEnd,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      reference: payment.reference,
    });
    await trackPayment(payment.workspaceId, {
      kind: "plan",
      item: payment.planId,
      amount: payment.amountMinor / 100,
      currency: payment.currency,
      provider: payment.provider,
    });
  }
  return {
    subscriptionId: data.subscription_id,
    paymentId: data.payment_id,
    balance: data.balance,
    alreadyRecorded: data.already_recorded,
  };
}

export type TopUpPayment = {
  workspaceId: string;
  provider: string;
  reference: string;
  amountMinor: number;
  currency: Currency;
  credits: number;
  creditsExpireAt: Date;
  note: string;
  actorId?: string | null;
};

/** A top-up pack was paid: adds its credits. */
export async function recordTopUpPayment(payment: TopUpPayment) {
  const { data, error } = await db()
    .rpc("record_topup_payment", {
      p_workspace_id: payment.workspaceId,
      p_provider: payment.provider,
      p_provider_payment_id: payment.reference,
      p_amount_minor: payment.amountMinor,
      p_currency: payment.currency,
      p_credits: payment.credits,
      p_credits_expire_at: payment.creditsExpireAt.toISOString(),
      p_note: payment.note,
      p_actor: (payment.actorId ?? null) as string,
    })
    .single();
  if (error) fail(error);
  if (!data.already_recorded) {
    await trackPayment(payment.workspaceId, {
      kind: "topup",
      item: `${payment.credits} credits`,
      amount: payment.amountMinor / 100,
      currency: payment.currency,
      provider: payment.provider,
    });
  }
  return {
    paymentId: data.payment_id,
    balance: data.balance,
    alreadyRecorded: data.already_recorded,
  };
}

/** Analytics: the funnel's "paid" step, for each owner of the workspace (who signed it up). */
async function trackPayment(workspaceId: string, properties: AnalyticsEvents["payment_completed"]) {
  const { data: owners } = await db()
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspaceId)
    .eq("role", "owner");
  for (const owner of owners ?? []) {
    await track({ event: "payment_completed", userId: owner.user_id, properties });
  }
}

/** Ends the live plan now, or marks it to end with its month. */
export async function cancelSubscriptionRecord(
  workspaceId: string,
  options: { immediately: boolean; actorId?: string | null },
) {
  const { data, error } = await db()
    .rpc("cancel_subscription", {
      p_workspace_id: workspaceId,
      p_immediately: options.immediately,
      p_actor: (options.actorId ?? null) as string,
    })
    .single();
  if (error) fail(error);
  return data;
}

/**
 * The daily job (/api/cron/billing): plans whose month ended become "payment due" /
 * "canceled" / "expired", and unused credits whose time is up expire.
 */
export async function runBillingMaintenance() {
  const [plans, credits] = await Promise.all([
    db().rpc("close_ended_subscriptions", { p_grace_days: renewalGraceDays }),
    db().rpc("expire_due_credits", {}),
  ]);
  if (plans.error) fail(plans.error);
  if (credits.error) fail(credits.error);
  return {
    plansChanged: plans.data.length,
    workspacesExpired: credits.data.filter((row) => row.expired > 0).length,
    creditsExpired: credits.data.reduce((sum, row) => sum + row.expired, 0),
  };
}
