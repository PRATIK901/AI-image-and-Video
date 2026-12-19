import "server-only";

import { upgradeContact } from "@config/billing";
import { getPlan, getTopUpPack, type PlanId, type TopUpPackId } from "@config/pricing";
import { formatPrice, siteConfig, type Currency } from "@config/site";
import {
  planCreditsExpireAt,
  planPeriod,
  toMinorUnits,
  topUpCreditsExpireAt,
  whatsappLink,
} from "@/lib/billing";
import { grantCredits } from "@/server/credits";
import {
  cancelSubscriptionRecord,
  getLiveSubscription,
  recordPlanPayment,
  recordTopUpPayment,
} from "./records";
import type { PaymentProvider } from "./types";

// The "manual" provider, used until we pick a payment company: the buy buttons ask people to
// contact us (WhatsApp / email), they pay by UPI, and the admin records the payment at
// /admin/billing (activatePlan, addTopUp, grantBonus below). Renewing = recording next
// month's payment the same way.

const day = (date: Date) =>
  date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const manualProvider: PaymentProvider = {
  id: "manual",

  async createCheckout(item, workspace, currency) {
    const wanted =
      item.kind === "plan"
        ? `the ${getPlan(item.planId).name} plan (${formatPrice(getPlan(item.planId).price[currency], currency)} a month)`
        : `${getTopUpPack(item.packId).credits.toLocaleString("en-IN")} extra credits (${formatPrice(getTopUpPack(item.packId).price[currency], currency)})`;
    const message = `Hi! I'd like to buy ${wanted} for my ${siteConfig.name} workspace "${workspace.name}" (account: ${workspace.email}).`;
    const subject = `Upgrade: ${workspace.name}`;
    return {
      kind: "contact",
      title: upgradeContact.title,
      message: upgradeContact.text,
      whatsappUrl: whatsappLink(siteConfig.whatsappNumber, message),
      emailUrl: `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
    };
  },

  async handleWebhook() {
    return { status: 404, body: { error: "The manual provider has no webhooks." } };
  },

  async cancelSubscription(workspaceId, options) {
    await cancelSubscriptionRecord(workspaceId, {
      immediately: options?.immediately ?? false,
      actorId: options?.actorId,
    });
  },

  async getPortalUrl() {
    return null;
  },
};

type Paid = {
  workspaceId: string;
  currency: Currency;
  /** What the person actually paid, in ₹ or $ (whole or with paise / cents). */
  amountPaid: number;
  /** UPI / bank reference (UTR). The same reference is never recorded twice. */
  reference: string;
  actorId: string;
  now?: Date;
};

/**
 * Admin: a plan was paid by UPI. Starts the plan (or the next month of it, if paid before the
 * current month ends) and adds its credits, which last the month + 1 more month.
 */
export async function activatePlan(input: Paid & { planId: PlanId }) {
  const now = input.now ?? new Date();
  const plan = getPlan(input.planId);
  const current = await getLiveSubscription(input.workspaceId);
  const period = planPeriod(
    current && {
      planId: current.plan_id,
      periodEnd: current.current_period_end ? new Date(current.current_period_end) : null,
    },
    plan.id,
    now,
  );
  return recordPlanPayment({
    workspaceId: input.workspaceId,
    planId: plan.id,
    provider: manualProvider.id,
    reference: input.reference,
    amountMinor: toMinorUnits(input.amountPaid),
    currency: input.currency,
    periodStart: period.start,
    periodEnd: period.end,
    creditsExpireAt: planCreditsExpireAt(period.end),
    note: `${plan.name} plan, ${day(period.start)} – ${day(period.end)}`,
    actorId: input.actorId,
  });
}

/** Admin: a top-up pack was paid by UPI. Its credits last `creditValidity.topUpMonths`. */
export async function addTopUp(input: Paid & { packId: TopUpPackId }) {
  const now = input.now ?? new Date();
  const pack = getTopUpPack(input.packId);
  return recordTopUpPayment({
    workspaceId: input.workspaceId,
    provider: manualProvider.id,
    reference: input.reference,
    amountMinor: toMinorUnits(input.amountPaid),
    currency: input.currency,
    credits: pack.credits,
    creditsExpireAt: topUpCreditsExpireAt(now),
    note: `${pack.credits.toLocaleString("en-IN")} extra credits`,
    actorId: input.actorId,
  });
}

/** Admin: free credits (a beta gift, a goodwill refund). They never expire. */
export async function grantBonus(input: { workspaceId: string; credits: number; note: string }) {
  return grantCredits({
    workspaceId: input.workspaceId,
    amount: input.credits,
    type: "grant",
    note: input.note,
  });
}
