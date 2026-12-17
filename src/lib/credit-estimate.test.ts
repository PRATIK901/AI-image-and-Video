import { describe, expect, it } from "vitest";
import { creditCosts } from "@config/pricing";
import {
  calculateCredits,
  pricesFromModels,
  type CreditPrices,
  type PricedModel,
} from "@/lib/credit-estimate";

// Same prices as the seeded models table (and config/pricing.ts).
const prices: CreditPrices = {
  ad: { standard: 200, hd: 400, premium: 1000 },
  hook: { standard: 50, hd: 50, premium: 50 },
  language: 50,
};

const model = (overrides: Partial<PricedModel>): PricedModel => ({
  type: "avatar",
  tier: "standard",
  credits: 200,
  credits_per_hook: 50,
  sort_order: 0,
  enabled: true,
  ...overrides,
});

const seededModels: PricedModel[] = [
  model({ tier: "standard", credits: 200, sort_order: 10 }),
  model({ tier: "hd", credits: 400, sort_order: 20 }),
  model({ tier: "premium", credits: 1000, sort_order: 30 }),
  model({ type: "lipsync", tier: null, credits: 50, credits_per_hook: null, sort_order: 40 }),
];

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

describe("pricesFromModels", () => {
  it("reads ad, hook and language prices from the models", () => {
    expect(pricesFromModels(seededModels)).toEqual(prices);
  });

  it("matches the prices on the website (config/pricing.ts)", () => {
    const fromDb = pricesFromModels(seededModels);
    expect(fromDb.ad).toEqual({
      standard: creditCosts.standardAd.credits,
      hd: creditCosts.hdAd.credits,
      premium: creditCosts.premiumAd.credits,
    });
    expect(fromDb.hook.standard).toBe(creditCosts.extraHook.credits);
    expect(fromDb.language).toBe(creditCosts.translateAd.credits);
  });

  it("ignores disabled models and prefers the lowest sort order", () => {
    const models = [
      ...seededModels,
      model({ tier: "standard", credits: 999, sort_order: 1, enabled: false }),
      model({ tier: "standard", credits: 180, sort_order: 5 }),
    ];
    expect(pricesFromModels(models).ad.standard).toBe(180);
  });

  it("fails clearly when a tier has no presenter model", () => {
    const models = seededModels.filter((m) => m.tier !== "hd");
    expect(() => pricesFromModels(models)).toThrow(/hd tier/);
  });

  it("fails clearly without a lip-sync model", () => {
    const models = seededModels.filter((m) => m.type !== "lipsync");
    expect(() => pricesFromModels(models)).toThrow(/lip-sync/);
  });
});
