import { describe, expect, it } from "vitest";
import {
  adTiers,
  creditCosts,
  creditValidity,
  freeTrial,
  freeTrialLine,
  plans,
  topUpPacks,
} from "./pricing";

// config/pricing.ts is the one place for prices and credits (pages, billing, the models seed):
// these checks catch a typo before it reaches a pricing page or a payment.

const currencies = ["INR", "USD"] as const;
const isPositiveWhole = (value: number) => Number.isInteger(value) && value > 0;
const perCredit = (
  item: { price: Record<"INR" | "USD", number>; credits: number },
  currency: "INR" | "USD",
) => item.price[currency] / item.credits;
const standardAd = creditCosts.standardAd.credits;

describe("plans", () => {
  it("have whole, positive prices and credits that grow with each plan", () => {
    for (const plan of plans) {
      expect(isPositiveWhole(plan.credits), plan.id).toBe(true);
      for (const currency of currencies) expect(isPositiveWhole(plan.price[currency])).toBe(true);
    }
    for (let index = 1; index < plans.length; index++) {
      expect(plans[index].credits).toBeGreaterThan(plans[index - 1].credits);
      for (const currency of currencies) {
        expect(plans[index].price[currency]).toBeGreaterThan(plans[index - 1].price[currency]);
        // a bigger plan is better value
        expect(perCredit(plans[index], currency)).toBeLessThan(
          perCredit(plans[index - 1], currency),
        );
      }
    }
  });

  it("buy the number of standard ads the brief promises (~10, ~27, ~60)", () => {
    expect(plans.map((plan) => Math.floor(plan.credits / standardAd))).toEqual([10, 27, 60]);
  });

  it("have exactly one 'Most popular' plan", () => {
    expect(plans.filter((plan) => plan.popular)).toHaveLength(1);
  });
});

describe("top-up packs", () => {
  it("cost less per credit when bigger, but more than any plan (a plan stays the better deal)", () => {
    for (const currency of currencies) {
      const priciestPlan = Math.max(...plans.map((plan) => perCredit(plan, currency)));
      for (let index = 0; index < topUpPacks.length; index++) {
        const pack = topUpPacks[index];
        expect(isPositiveWhole(pack.credits) && isPositiveWhole(pack.price[currency])).toBe(true);
        expect(perCredit(pack, currency)).toBeGreaterThan(priciestPlan);
        if (index > 0) {
          expect(perCredit(pack, currency)).toBeLessThan(
            perCredit(topUpPacks[index - 1], currency),
          );
        }
      }
    }
  });
});

describe("credit costs", () => {
  it("are whole, positive numbers", () => {
    for (const [id, cost] of Object.entries(creditCosts)) {
      expect(isPositiveWhole(cost.credits), id).toBe(true);
    }
  });

  it("order the tiers Standard < HD < Premium, at the ad prices", () => {
    expect(adTiers.map((tier) => tier.credits)).toEqual([
      creditCosts.standardAd.credits,
      creditCosts.hdAd.credits,
      creditCosts.premiumAd.credits,
    ]);
    expect(standardAd).toBeLessThan(creditCosts.hdAd.credits);
    expect(creditCosts.hdAd.credits).toBeLessThan(creditCosts.premiumAd.credits);
  });

  it("keep add-ons cheaper than a new ad", () => {
    expect(creditCosts.extraHook.credits).toBeLessThan(standardAd);
    expect(creditCosts.translateAd.credits).toBeLessThan(standardAd);
  });
});

describe("free trial", () => {
  it("is worth exactly the promised number of watermarked Standard ads", () => {
    expect(freeTrial.credits).toBe(freeTrial.ads * standardAd);
    expect(freeTrial).toMatchObject({ tier: "Standard", watermarked: true });
    expect(freeTrialLine).toContain(`${freeTrial.ads} standard ads`);
  });

  it("and all credits last a whole, positive time", () => {
    for (const [rule, value] of Object.entries(creditValidity)) {
      expect(isPositiveWhole(value), rule).toBe(true);
    }
  });
});
