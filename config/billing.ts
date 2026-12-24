import { creditCosts } from "@config/pricing";

// ---------------------------------------------------------------------------
// Billing screens and rules (prices, packs and credit validity: config/pricing.ts).
// ---------------------------------------------------------------------------

/**
 * The payment company in use (src/server/billing). "manual" = no online payments yet: people
 * contact us, pay by UPI, and the admin records it at /admin/billing.
 */
export const paymentProviderId = "manual" as const;

/** Below this balance the app shows the "running low" banner (one standard ad). */
export const lowCreditThreshold = creditCosts.standardAd.credits;

/** Days a plan stays "payment due" after its month ends before it counts as ended. */
export const renewalGraceDays = 7;

/** "Payments coming soon" box (upgrade / top-up buttons while the provider is "manual"). */
export const upgradeContact = {
  title: "Payments coming soon",
  text: "Online payments are almost ready. Until then, contact us on WhatsApp or email to upgrade: pay by UPI and we add your plan or credits, usually within a few hours.",
  whatsappLabel: "Chat on WhatsApp",
  emailLabel: "Email us",
};

/** Credit history on /app/billing: filters live in the address (?kind=…&range=…&page=…). */
export const ledgerHistory = {
  pageSize: 25,
} as const;

export const ledgerKinds = [
  { id: "all", label: "Everything", types: null },
  { id: "added", label: "Credits added", types: ["topup", "trial"] },
  { id: "spent", label: "Spent", types: ["reserve", "commit"] },
  { id: "refunds", label: "Refunds", types: ["refund"] },
  { id: "bonus", label: "Bonus & corrections", types: ["grant", "bonus"] },
  { id: "expired", label: "Expired", types: ["expire"] },
] as const;

export const ledgerRanges = [
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
  { id: "1y", label: "Last 12 months", days: 365 },
  { id: "all", label: "All time", days: null },
] as const;

export type LedgerKindId = (typeof ledgerKinds)[number]["id"];
export type LedgerRangeId = (typeof ledgerRanges)[number]["id"];

/** Words for each kind of ledger row (when the row has no note of its own). */
export const ledgerEntryLabels: Record<string, string> = {
  topup: "Credits bought",
  reserve: "Held for a job",
  commit: "Job finished",
  refund: "Refund (failed job)",
  trial: "Free-trial credits",
  grant: "Bonus credits",
  bonus: "Bonus credits (invite or referral)",
  expire: "Credits expired",
};

/** Words for the job a spend row belongs to. */
export const jobKindLabels: Record<string, string> = {
  script: "Script",
  voice: "Voice-over",
  avatar: "AI presenter video",
  broll: "B-roll / product video",
  lipsync: "Lip-sync (translation)",
  image: "Images",
  transcript: "Caption timing",
};
