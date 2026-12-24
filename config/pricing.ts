// Plans, prices and credit costs: the SINGLE SOURCE OF TRUTH.
// The pricing page, the home page, the landing comparison table and (later) the billing
// code all read from here. Change a number here and it changes everywhere.
//
// NOTE: the database `models` table (CLAUDE.md §5) stores what each AI model costs US and
// what each generation charges in credits. Seed it from `creditCosts` below and keep the
// two in sync, so the website never shows a different price than the app charges.

import { siteConfig, type Currency } from "@config/site";

// ---------------------------------------------------------------------------
// What credits buy
// ---------------------------------------------------------------------------

export const creditCosts = {
  standardAd: {
    label: "Standard ad (20s)",
    detail: "AI presenter, voice, B-roll and captions",
    credits: 200,
  },
  hdAd: { label: "HD ad (20s)", detail: "Sharper, more realistic presenter", credits: 400 },
  premiumAd: {
    label: "Premium ad (20s)",
    detail: "Our most lifelike presenter and B-roll",
    credits: 1000,
  },
  extraHook: { label: "Extra hook variation", detail: "A new first 5 seconds", credits: 50 },
  imageSet: { label: "Product image set", detail: "4 product images", credits: 40 },
  translateAd: {
    label: "Same ad in another language",
    detail: "New voice, lip-synced",
    credits: 50,
  },
  // Image studio tools (chosen 2026-12-19: our cost ~₹1.6 each, see scripts/seed-models.ts)
  backgroundRemove: {
    label: "Background remove",
    detail: "One image, transparent PNG",
    credits: 5,
  },
  upscale: { label: "Upscale", detail: "One image, twice the size", credits: 5 },
  // per 5 seconds (our cost ~₹37 for 5 s): a 10 s video costs twice this
  productVideo: {
    label: "Product video (5s)",
    detail: "One of your images brought to life",
    credits: 75,
  },
} as const;

export type CreditProduct = keyof typeof creditCosts;

/** Ad quality tiers (used by the calculator and the "about X ads" lines). */
export const adTiers = [
  { id: "standard", label: "Standard", credits: creditCosts.standardAd.credits },
  { id: "hd", label: "HD", credits: creditCosts.hdAd.credits },
  { id: "premium", label: "Premium", credits: creditCosts.premiumAd.credits },
] as const;

export type AdTierId = (typeof adTiers)[number]["id"];

// ---------------------------------------------------------------------------
// Plans (monthly). Yearly billing is not offered yet.
// ---------------------------------------------------------------------------

export type PlanId = "starter" | "growth" | "agency";

export type Plan = {
  id: PlanId;
  name: string;
  /** Monthly price in whole units (₹ or $). */
  price: Record<Currency, number>;
  /** Credits added every month. */
  credits: number;
  description: string;
  /** Shown with a "Most popular" badge. */
  popular?: boolean;
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: { INR: 1999, USD: 29 },
    credits: 2000,
    description: "For brands testing their first AI ads.",
  },
  {
    id: "growth",
    name: "Growth",
    price: { INR: 4999, USD: 79 },
    credits: 5500,
    description: "For brands launching new ads every week.",
    popular: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: { INR: 9999, USD: 149 },
    credits: 12000,
    description: "For agencies and teams running many brands.",
  },
];

/** Included in every paid plan. NOTE: confirm before launch. */
export const planFeatures = [
  "Standard, HD and Premium ads",
  "English, Hindi and Hinglish",
  "9:16, 4:5 and 1:1 exports",
  "No watermark, commercial use",
];

export const billing = {
  /** Only monthly billing for now. */
  period: "month",
  yearlyAvailable: false,
};

// ---------------------------------------------------------------------------
// Top-up packs: extra credits without changing plan (one-off payments)
// ---------------------------------------------------------------------------

export type TopUpPackId = "credits-500" | "credits-1500" | "credits-4000";

export type TopUpPack = {
  id: TopUpPackId;
  credits: number;
  /** Price in whole units (₹ or $). A bit more per credit than a plan; bigger packs cost less. */
  price: Record<Currency, number>;
};

export const topUpPacks: TopUpPack[] = [
  { id: "credits-500", credits: 500, price: { INR: 649, USD: 9 } },
  { id: "credits-1500", credits: 1500, price: { INR: 1799, USD: 25 } },
  { id: "credits-4000", credits: 4000, price: { INR: 4399, USD: 59 } },
];

/**
 * How long credits last (spending always uses the credits that expire first):
 * - free trial: `trialDays` after sign-up (the database sets this too: change both);
 * - plan credits: their billing month + `planRolloverMonths` (unused credits roll over once);
 * - top-up packs: `topUpMonths`;
 * - bonus credits from us: never.
 */
export const creditValidity = {
  trialDays: 14,
  planRolloverMonths: 1,
  topUpMonths: 12,
} as const;

export const freeTrial = {
  credits: 600,
  /** 600 credits = 3 standard ads. */
  ads: 3,
  tier: "Standard",
  watermarked: true,
  cardRequired: false,
};

/**
 * Bonus credits (ledger type "bonus": beta invite codes and referrals). They never expire and,
 * like the trial, keep the trial's limits (Standard only, watermarked) until the workspace buys
 * credits. Invite codes set their own amount (made in /admin/invites, at most `inviteMaxCredits`).
 */
export const bonusCredits = {
  /** Each side of a referral, once the friend's first ad is finished. */
  referral: 200,
  /** A workspace earns at most this many referral rewards (the friend always gets theirs). */
  maxReferralRewards: 25,
  inviteMaxCredits: 10000,
} as const;

/** "Start free with 3 standard ads, no card needed." — used under sign-up buttons. */
export const freeTrialLine = `Start free with ${freeTrial.ads} standard ads${freeTrial.cardRequired ? "" : ", no card needed"}.`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** True for "starter" | "growth" | "agency" (e.g. checking a ?plan= value from a link). */
export function isPlanId(value: unknown): value is PlanId {
  return plans.some((plan) => plan.id === value);
}

export function getPlan(id: PlanId): Plan {
  const plan = plans.find((candidate) => candidate.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** How many ads of one tier a number of credits buys: adsFor(2000) -> 10 standard ads. */
export function adsFor(credits: number, creditsPerAd: number = creditCosts.standardAd.credits) {
  return Math.floor(credits / creditsPerAd);
}

/** Price of one standard ad on a plan: Starter in INR -> 199.9. */
export function pricePerStandardAd(plan: Plan, currency: Currency): number {
  return (plan.price[currency] / plan.credits) * creditCosts.standardAd.credits;
}

/** Cheapest plan that covers the credits needed, or null if even the biggest plan is too small. */
export function recommendPlan(creditsNeeded: number): Plan | null {
  return plans.find((plan) => plan.credits >= creditsNeeded) ?? null;
}

export function isTopUpPackId(value: unknown): value is TopUpPackId {
  return topUpPacks.some((pack) => pack.id === value);
}

export function getTopUpPack(id: TopUpPackId): TopUpPack {
  const pack = topUpPacks.find((candidate) => candidate.id === id);
  if (!pack) throw new Error(`Unknown top-up pack: ${id}`);
  return pack;
}

/** Sign-up link that remembers the chosen plan: /signup?plan=growth */
export function signupHrefForPlan(id: PlanId): string {
  return `${siteConfig.auth.signup.href}?plan=${id}`;
}
