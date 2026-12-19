import { beforeEach, describe, expect, it, vi } from "vitest";

// The admin billing actions with the admin check and the billing code replaced by stand-ins.
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  admin: true,
  calls: [] as [string, unknown][],
  failure: null as Error | null,
}));
vi.mock("@/server/admin", () => ({
  requireAdmin: async () => {
    if (!state.admin) throw new Error("NOT_FOUND");
    return { id: "admin-1", email: "owner@example.com" };
  },
}));
const record = (name: string, result: unknown) => async (input: unknown) => {
  state.calls.push([name, input]);
  if (state.failure) throw state.failure;
  return result;
};
vi.mock("@/server/admin-audit", () => ({
  logAdminAction: async (entry: unknown) => {
    state.calls.push(["audit", entry]);
  },
}));
vi.mock("@/server/billing/manual", () => ({
  activatePlan: record("plan", { balance: 5500, alreadyRecorded: false }),
  addTopUp: record("topup", { balance: 1000, alreadyRecorded: true }),
  grantBonus: record("bonus", { balance: 700, ledgerId: "ledger-1" }),
}));
vi.mock("@/server/billing", () => ({
  getPaymentProvider: () => ({
    cancelSubscription: async (workspaceId: string, options: unknown) => {
      state.calls.push(["cancel", { workspaceId, options }]);
    },
  }),
}));

const { BillingError } = await import("@/server/billing/records");
const actions = await import("./actions");

const WS = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  state.admin = true;
  state.calls = [];
  state.failure = null;
});

describe("admin billing actions", () => {
  it("refuse anyone who isn't the admin", async () => {
    state.admin = false;
    await expect(
      actions.adminGrantBonus({ workspaceId: WS, credits: 10, note: "Thanks!" }),
    ).rejects.toThrow("NOT_FOUND");
    expect(state.calls).toEqual([]);
  });

  it("record a plan payment by the admin", async () => {
    const result = await actions.adminActivatePlan({
      workspaceId: WS,
      planId: "growth",
      currency: "INR",
      amountPaid: "4999",
      reference: " UTR998877 ",
    });
    expect(result).toEqual({ ok: "Plan active. New balance: 5,500 credits." });
    expect(state.calls).toEqual([
      [
        "plan",
        {
          workspaceId: WS,
          planId: "growth",
          currency: "INR",
          amountPaid: 4999,
          reference: "UTR998877",
          actorId: "admin-1",
        },
      ],
    ]);
  });

  it("say when a payment was already recorded", async () => {
    const result = await actions.adminAddTopUp({
      workspaceId: WS,
      packId: "credits-500",
      currency: "INR",
      amountPaid: 649,
      reference: "UTR1",
    });
    expect(result).toEqual({ ok: "This payment was already recorded: nothing changed." });
  });

  it("need a reference, a known plan and a note", async () => {
    expect(
      await actions.adminActivatePlan({
        workspaceId: WS,
        planId: "growth",
        currency: "INR",
        amountPaid: 1,
        reference: "",
      }),
    ).toHaveProperty("error");
    expect(
      await actions.adminActivatePlan({
        workspaceId: WS,
        planId: "mega" as "growth",
        currency: "INR",
        amountPaid: 1,
        reference: "UTR12345",
      }),
    ).toHaveProperty("error");
    expect(
      await actions.adminGrantBonus({ workspaceId: WS, credits: 0, note: "zero" }),
    ).toHaveProperty("error");
    expect(await actions.adminGrantBonus({ workspaceId: WS, credits: 5, note: "" })).toHaveProperty(
      "error",
    );
    expect(state.calls).toEqual([]);
  });

  it("show billing errors in words", async () => {
    state.failure = new BillingError(
      "PAYMENT_REFERENCE_USED",
      "This reference was used for another payment.",
    );
    expect(
      await actions.adminActivatePlan({
        workspaceId: WS,
        planId: "starter",
        currency: "INR",
        amountPaid: 1999,
        reference: "UTR12345",
      }),
    ).toEqual({ error: "This reference was used for another payment." });
  });

  it("cancel at the end of the month or now", async () => {
    expect(await actions.adminCancelPlan(WS, false)).toEqual({
      ok: "Plan will end with its current month.",
    });
    expect(await actions.adminCancelPlan(WS, true)).toEqual({ ok: "Plan ended now." });
    expect(await actions.adminCancelPlan("nope", true)).toEqual({ error: "Pick a workspace." });
    expect(state.calls).toEqual([
      ["cancel", { workspaceId: WS, options: { immediately: false, actorId: "admin-1" } }],
      ["cancel", { workspaceId: WS, options: { immediately: true, actorId: "admin-1" } }],
    ]);
  });

  it("name the admin in the audit log when credits are given or taken", async () => {
    expect(
      await actions.adminGrantBonus({ workspaceId: WS, credits: -50, note: "Wrong top-up" }),
    ).toEqual({ ok: "Done. New balance: 700 credits." });
    expect(state.calls.at(-1)).toEqual([
      "audit",
      {
        actorId: "admin-1",
        action: "admin.credits_changed",
        workspaceId: WS,
        target: { table: "credit_ledger", id: "ledger-1" },
        details: { credits: -50, note: "Wrong top-up" },
      },
    ]);
  });
});
