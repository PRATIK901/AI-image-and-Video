import type { PlanId, TopUpPackId } from "@config/pricing";
import type { Currency } from "@config/site";

// The billing layer doesn't know which payment company we use. Each company is one
// PaymentProvider (today only "manual": src/server/billing/manual.ts). Whatever the provider
// says was paid is written with the shared functions in records.ts, so credits, plans and
// expiry work the same for every provider.

/** What someone wants to buy. */
export type BillingItem = { kind: "plan"; planId: PlanId } | { kind: "topup"; packId: TopUpPackId };

/** The workspace buying, and the signed-in person's email (providers prefill it). */
export type BillingWorkspace = { id: string; name: string; email: string };

/** Where the buy button leads. */
export type CheckoutResult =
  /** A payment page at the provider (a future provider). */
  | { kind: "redirect"; url: string }
  /** No online payment: ask the person to contact us ("manual"). */
  | {
      kind: "contact";
      title: string;
      message: string;
      whatsappUrl: string | null;
      emailUrl: string;
    };

/** What a webhook route should answer. */
export type WebhookOutcome = { status: number; body: Record<string, unknown> };

export interface PaymentProvider {
  /** Saved in payments.provider / subscriptions.provider, e.g. "manual", "razorpay". */
  readonly id: string;
  /** Start buying a plan or a top-up pack. */
  createCheckout(
    item: BillingItem,
    workspace: BillingWorkspace,
    currency: Currency,
  ): Promise<CheckoutResult>;
  /** The provider tells us about a payment (POST /api/webhooks/billing). Must be idempotent. */
  handleWebhook(request: Request): Promise<WebhookOutcome>;
  /** Stop the plan at the end of its month (or now). */
  cancelSubscription(
    workspaceId: string,
    options?: { immediately?: boolean; actorId?: string | null },
  ): Promise<void>;
  /** The provider's page for cards and invoices, or null when there is none. */
  getPortalUrl(workspaceId: string): Promise<string | null>;
}
