import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPlan, getTopUpPack } from "@config/pricing";
import { addMonths } from "@/lib/billing";

// The manual provider with the database functions replaced by stand-ins (the SQL itself is
// tested in supabase/tests/billing.test.sql).
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  live: null as Record<string, unknown> | null,
  plans: [] as Record<string, unknown>[],
  topUps: [] as Record<string, unknown>[],
  grants: [] as Record<string, unknown>[],
  cancels: [] as unknown[][],
}));
vi.mock("./records", () => ({
  getLiveSubscription: async () => state.live,
  recordPlanPayment: async (payment: Record<string, unknown>) => (
    state.plans.push(payment),
    { subscriptionId: "s", paymentId: "p", balance: 5500, alreadyRecorded: false }
  ),
  recordTopUpPayment: async (payment: Record<string, unknown>) => (
    state.topUps.push(payment),
    { paymentId: "p", balance: 500, alreadyRecorded: false }
  ),
  cancelSubscriptionRecord: async (...args: unknown[]) => state.cancels.push(args),
}));
vi.mock("@/server/credits", () => ({
  grantCredits: async (grant: Record<string, unknown>) => (
    state.grants.push(grant),
    { balance: 700 }
  ),
}));
vi.mock("@config/site", async (original) => {
  const site = await original<typeof import("@config/site")>();
  return { ...site, siteConfig: { ...site.siteConfig, whatsappNumber: "919876543210" } };
});

const { manualProvider, activatePlan, addTopUp, grantBonus } = await import("./manual");

const WS = "11111111-1111-4111-8111-111111111111";
const now = new Date("2026-12-19T10:00:00Z");

beforeEach(() => {
  state.live = null;
  state.plans = [];
  state.topUps = [];
  state.grants = [];
  state.cancels = [];
});

describe("manualProvider.createCheckout", () => {
  it("asks people to contact us, with the request written out", async () => {
    const result = await manualProvider.createCheckout(
      { kind: "plan", planId: "growth" },
      { id: WS, name: "Glow Labs", email: "owner@example.com" },
      "INR",
    );
    expect(result.kind).toBe("contact");
    if (result.kind !== "contact") return;
    expect(result.title).toBe("Payments coming soon");
    expect(result.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    const message = decodeURIComponent(result.whatsappUrl!.split("text=")[1]!);
    expect(message).toContain(getPlan("growth").name);
    expect(message).toContain("Glow Labs");
    expect(result.emailUrl).toMatch(/^mailto:/);
  });

  it("names the pack and its price for a top-up", async () => {
    const result = await manualProvider.createCheckout(
      { kind: "topup", packId: "credits-1500" },
      { id: WS, name: "Glow Labs", email: "owner@example.com" },
      "USD",
    );
    if (result.kind !== "contact") throw new Error("expected contact");
    expect(decodeURIComponent(result.emailUrl)).toContain(
      `$${getTopUpPack("credits-1500").price.USD}`,
    );
  });

  it("has no webhooks or portal", async () => {
    expect((await manualProvider.handleWebhook(new Request("https://x.test"))).status).toBe(404);
    expect(await manualProvider.getPortalUrl(WS)).toBeNull();
  });

  it("cancels at the end of the month unless told otherwise", async () => {
    await manualProvider.cancelSubscription(WS);
    await manualProvider.cancelSubscription(WS, { immediately: true, actorId: "admin" });
    expect(state.cancels).toEqual([
      [WS, { immediately: false, actorId: undefined }],
      [WS, { immediately: true, actorId: "admin" }],
    ]);
  });
});

describe("activatePlan", () => {
  const paid = {
    workspaceId: WS,
    currency: "INR" as const,
    amountPaid: 4999,
    reference: "UTR123",
    actorId: "admin",
    now,
  };

  it("starts a month now and keeps the credits one more month", async () => {
    await activatePlan({ ...paid, planId: "growth" });
    const [payment] = state.plans;
    expect(payment).toMatchObject({
      workspaceId: WS,
      planId: "growth",
      provider: "manual",
      reference: "UTR123",
      amountMinor: 499900,
      currency: "INR",
      periodStart: now,
      periodEnd: addMonths(now, 1),
      creditsExpireAt: addMonths(now, 2),
      actorId: "admin",
    });
  });

  it("adds the next month when renewed before the month ends", async () => {
    state.live = { plan_id: "growth", current_period_end: "2026-12-25T00:00:00.000Z" };
    await activatePlan({ ...paid, planId: "growth" });
    expect(state.plans[0]).toMatchObject({
      periodStart: new Date("2026-12-25T00:00:00Z"),
      periodEnd: new Date("2027-01-25T00:00:00Z"),
    });
  });
});

describe("addTopUp and grantBonus", () => {
  it("adds a pack's credits for 12 months", async () => {
    await addTopUp({
      workspaceId: WS,
      currency: "USD",
      amountPaid: 9,
      reference: "PAY-1",
      actorId: "admin",
      now,
      packId: "credits-500",
    });
    expect(state.topUps[0]).toMatchObject({
      credits: getTopUpPack("credits-500").credits,
      amountMinor: 900,
      currency: "USD",
      creditsExpireAt: addMonths(now, 12),
    });
  });

  it("gives bonus credits as a grant with the note", async () => {
    await grantBonus({ workspaceId: WS, credits: 100, note: "Beta tester bonus" });
    expect(state.grants).toEqual([
      { workspaceId: WS, amount: 100, type: "grant", note: "Beta tester bonus" },
    ]);
  });
});
