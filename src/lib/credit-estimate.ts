// How many credits an ad order costs. Pure functions (no database), so they are easy to test
// and can also run in the browser (e.g. a live price on the Create ad page).
// The prices themselves come from the database `models` table: see estimateCredits() in
// src/server/credits.ts, which loads them and calls calculateCredits().

import { z } from "zod";
import { creditCosts } from "@config/pricing";
import { Constants, type Database } from "@/lib/supabase/types";

export type AdTier = Database["public"]["Enums"]["ad_tier"];
export type AdLanguage = Database["public"]["Enums"]["ad_language"];
type ModelRow = Database["public"]["Tables"]["models"]["Row"];

/** Most a single order may ask for. */
export const adConfigLimits = { variations: 5, extraHooks: 5, languages: 4 } as const;

/**
 * One ad order:
 * - tier: Standard / HD / Premium presenter quality
 * - variations: how many different ads (each with its own script and presenter)
 * - extraHooks: extra hook versions of EACH ad (same ad, new first 5 seconds)
 * - languages: the languages every video is made in; the first one is the original
 */
export const adConfigSchema = z.object({
  tier: z.enum(Constants.public.Enums.ad_tier),
  variations: z.number().int().min(1).max(adConfigLimits.variations),
  extraHooks: z.number().int().min(0).max(adConfigLimits.extraHooks),
  languages: z
    .array(z.enum(Constants.public.Enums.ad_language))
    .min(1, "Pick at least one language.")
    .max(adConfigLimits.languages)
    .refine((list) => new Set(list).size === list.length, "Pick each language only once."),
});

export type AdConfig = z.infer<typeof adConfigSchema>;

/** Credit prices from the models table. */
export type CreditPrices = {
  /** One whole ad, per tier (the tier's presenter model). */
  ad: Record<AdTier, number>;
  /** One extra hook variation, per tier. */
  hook: Record<AdTier, number>;
  /** One video re-voiced in one extra language (the lip-sync model). */
  language: number;
};

export type PricedModel = Pick<
  ModelRow,
  "type" | "tier" | "credits" | "credits_per_hook" | "sort_order" | "enabled"
>;

/**
 * Turns models table rows into prices. Per tier the enabled presenter (avatar) model with
 * the lowest sort_order sets the ad and hook price; the first enabled lip-sync model sets
 * the price per extra language. Throws if a price is missing.
 */
export function pricesFromModels(models: PricedModel[]): CreditPrices {
  const enabled = models
    .filter((model) => model.enabled)
    .sort((a, b) => a.sort_order - b.sort_order);

  const presenter = (tier: AdTier) => {
    const model = enabled.find((m) => m.type === "avatar" && m.tier === tier);
    if (!model || model.credits_per_hook == null) {
      throw new Error(`No enabled presenter model with prices for the ${tier} tier.`);
    }
    return model;
  };
  const lipsync = enabled.find((model) => model.type === "lipsync");
  if (!lipsync) throw new Error("No enabled lip-sync model for other languages.");

  const tiers = Constants.public.Enums.ad_tier;
  return {
    ad: Object.fromEntries(tiers.map((tier) => [tier, presenter(tier).credits])) as Record<
      AdTier,
      number
    >,
    hook: Object.fromEntries(
      tiers.map((tier) => [tier, presenter(tier).credits_per_hook ?? 0]),
    ) as Record<AdTier, number>,
    language: lipsync.credits,
  };
}

export type CreditLine = {
  id: "ads" | "hooks" | "languages";
  label: string;
  quantity: number;
  unitCredits: number;
  credits: number;
};

export type CreditEstimate = { total: number; lines: CreditLine[] };

const adLabels: Record<AdTier, string> = {
  standard: creditCosts.standardAd.label,
  hd: creditCosts.hdAd.label,
  premium: creditCosts.premiumAd.label,
};

/**
 * Credits for an order, with one line per kind of work:
 *   ads       = variations × ad price
 *   hooks     = variations × extraHooks × hook price
 *   languages = every finished video (variations × (1 + extraHooks))
 *               × extra languages (languages − 1) × language price
 * Throws a ZodError if the order is invalid (e.g. 0 variations).
 */
export function calculateCredits(prices: CreditPrices, config: AdConfig): CreditEstimate {
  const { tier, variations, extraHooks, languages } = adConfigSchema.parse(config);
  const videos = variations * (1 + extraHooks);

  const items: Omit<CreditLine, "credits">[] = [
    { id: "ads", label: adLabels[tier], quantity: variations, unitCredits: prices.ad[tier] },
    {
      id: "hooks",
      label: creditCosts.extraHook.label,
      quantity: variations * extraHooks,
      unitCredits: prices.hook[tier],
    },
    {
      id: "languages",
      label: creditCosts.translateAd.label,
      quantity: videos * (languages.length - 1),
      unitCredits: prices.language,
    },
  ];
  const lines: CreditLine[] = items
    .filter((line) => line.quantity > 0)
    .map((line) => ({ ...line, credits: line.quantity * line.unitCredits }));

  return { total: lines.reduce((sum, line) => sum + line.credits, 0), lines };
}
