import { describe, expect, it } from "vitest";
import { creditCosts } from "@config/pricing";
import {
  calculateCredits,
  pricesFromCatalog,
  type CreditPrices,
  type PricedModel,
  type PricedPreset,
} from "@/lib/credit-estimate";

// Same prices as the seeded models table (and config/pricing.ts).
const prices: CreditPrices = {
  ad: { standard: 200, hd: 400, premium: 1000 },
  hook: { standard: 50, hd: 50, premium: 50 },
  language: 50,
};

const avatar = (slug: string, credits: number): PricedPreset["avatar"] => ({
  slug,
  credits,
  credits_per_hook: 50,
  enabled: true,
});

// Same as the seeded catalog (scripts/seed-models.ts).
const presets: PricedPreset[] = [
  { tier: "standard", avatar: avatar("flashtalk", 200) },
  { tier: "hd", avatar: avatar("kling-avatar-v2-standard", 400) },
  { tier: "premium", avatar: avatar("kling-avatar-v2-pro", 1000) },
];
const lipsync: PricedModel = { type: "lipsync", credits: 50, sort_order: 40, enabled: true };

describe("calculateCredits", () => {
  it("one Standard ad in one language costs one Standard ad", () => {
    const estimate = calculateCredits(prices, {
      tier: "standard",
      variations: 1,
      extraHooks: 0,
      languages: ["english"],
    });
    expect(estimate.total).toBe(200);
    expect(estimate.lines).toEqual([
      {
        id: "ads",
        label: creditCosts.standardAd.label,
        quantity: 1,
        unitCredits: 200,
        credits: 200,
      },
    ]);
  });

  it("prices each tier differently", () => {
    const total = (tier: "standard" | "hd" | "premium") =>
      calculateCredits(prices, { tier, variations: 1, extraHooks: 0, languages: ["hindi"] }).total;
    expect([total("standard"), total("hd"), total("premium")]).toEqual([200, 400, 1000]);
  });

  it("multiplies by the number of variations", () => {
    const estimate = calculateCredits(prices, {
      tier: "hd",
      variations: 3,
      extraHooks: 0,
      languages: ["english"],
    });
    expect(estimate.total).toBe(3 * 400);
  });

  it("charges extra hooks for every variation", () => {
    const estimate = calculateCredits(prices, {
      tier: "standard",
      variations: 2,
      extraHooks: 3,
      languages: ["english"],
    });
    // 2 ads + 2 × 3 hooks
    expect(estimate.lines.map((line) => [line.id, line.quantity, line.credits])).toEqual([
      ["ads", 2, 400],
      ["hooks", 6, 300],
    ]);
    expect(estimate.total).toBe(700);
  });

  it("re-voices every finished video in every extra language", () => {
    const estimate = calculateCredits(prices, {
      tier: "standard",
      variations: 2,
      extraHooks: 1,
      languages: ["english", "hindi", "hinglish"],
    });
    // videos = 2 ads × (1 + 1 hook) = 4; extra languages = 2 → 8 re-voiced videos
    expect(estimate.lines.find((line) => line.id === "languages")).toMatchObject({
      quantity: 8,
      credits: 400,
    });
    expect(estimate.total).toBe(2 * 200 + 2 * 50 + 8 * 50);
  });

  it("leaves out lines that cost nothing", () => {
    const estimate = calculateCredits(prices, {
      tier: "premium",
      variations: 1,
      extraHooks: 0,
      languages: ["english"],
    });
    expect(estimate.lines.map((line) => line.id)).toEqual(["ads"]);
  });

  it("uses whatever prices the database gives", () => {
    const cheaper = { ...prices, ad: { ...prices.ad, standard: 150 }, language: 30 };
    const estimate = calculateCredits(cheaper, {
      tier: "standard",
      variations: 1,
      extraHooks: 0,
      languages: ["english", "tamil"],
    });
    expect(estimate.total).toBe(150 + 30);
  });

  it.each([
    ["no variations", { variations: 0 }],
    ["too many variations", { variations: 6 }],
    ["half a variation", { variations: 1.5 }],
    ["negative hooks", { extraHooks: -1 }],
    ["too many hooks", { extraHooks: 6 }],
    ["no language", { languages: [] }],
    ["the same language twice", { languages: ["hindi", "hindi"] }],
    ["an unknown language", { languages: ["french"] }],
    ["an unknown tier", { tier: "ultra" }],
  ])("rejects an order with %s", (_name, change) => {
    const order = {
      tier: "standard",
      variations: 1,
      extraHooks: 0,
      languages: ["english"],
      ...change,
    };
    // @ts-expect-error -- deliberately invalid input
    expect(() => calculateCredits(prices, order)).toThrow();
  });
});

describe("pricesFromCatalog", () => {
  it("prices each tier from its preset's presenter model", () => {
    expect(pricesFromCatalog(presets, [lipsync])).toEqual(prices);
  });

  it("matches the prices on the website (config/pricing.ts)", () => {
    const fromDb = pricesFromCatalog(presets, [lipsync]);
    expect(fromDb.ad).toEqual({
      standard: creditCosts.standardAd.credits,
      hd: creditCosts.hdAd.credits,
      premium: creditCosts.premiumAd.credits,
    });
    expect(fromDb.hook.standard).toBe(creditCosts.extraHook.credits);
    expect(fromDb.language).toBe(creditCosts.translateAd.credits);
  });

  it("follows the preset when a tier switches presenter", () => {
    const swapped = presets.map((preset) =>
      preset.tier === "premium" ? { ...preset, avatar: avatar("omnihuman-1.5", 1200) } : preset,
    );
    expect(pricesFromCatalog(swapped, [lipsync]).ad.premium).toBe(1200);
  });

  it("uses the first enabled lip-sync model", () => {
    const models: PricedModel[] = [
      { ...lipsync, credits: 99, sort_order: 1, enabled: false },
      { ...lipsync, credits: 45, sort_order: 30 },
      lipsync,
    ];
    expect(pricesFromCatalog(presets, models).language).toBe(45);
  });

  it("fails clearly when a tier has no preset", () => {
    const missing = presets.filter((preset) => preset.tier !== "hd");
    expect(() => pricesFromCatalog(missing, [lipsync])).toThrow(/hd tier/);
  });

  it("fails clearly when a preset's presenter is switched off", () => {
    const off = presets.map((preset) =>
      preset.tier === "standard"
        ? { ...preset, avatar: { ...preset.avatar, enabled: false } }
        : preset,
    );
    expect(() => pricesFromCatalog(off, [lipsync])).toThrow(/flashtalk\) is switched off/);
  });

  it("fails clearly without a lip-sync model", () => {
    expect(() => pricesFromCatalog(presets, [])).toThrow(/lip-sync/);
  });
});
