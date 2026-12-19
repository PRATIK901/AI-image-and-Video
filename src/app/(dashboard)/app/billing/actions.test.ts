import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ checkouts: [] as unknown[][] }));
vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({
    user: { id: "user-1", email: "owner@example.com" },
    workspace: { id: "ws-1", name: "Glow Labs", currency: "USD" },
  }),
}));
vi.mock("@/server/billing", () => ({
  getPaymentProvider: () => ({
    createCheckout: async (...args: unknown[]) => (
      state.checkouts.push(args),
      { kind: "redirect", url: "https://pay.example.com/x" }
    ),
  }),
}));

const { startCheckout } = await import("./actions");

describe("startCheckout", () => {
  it("passes the item, workspace and its currency to the provider", async () => {
    expect(await startCheckout({ kind: "topup", packId: "credits-4000" })).toEqual({
      kind: "redirect",
      url: "https://pay.example.com/x",
    });
    expect(state.checkouts).toEqual([
      [
        { kind: "topup", packId: "credits-4000" },
        { id: "ws-1", name: "Glow Labs", email: "owner@example.com" },
        "USD",
      ],
    ]);
  });

  it("refuses unknown plans and packs", async () => {
    expect(await startCheckout({ kind: "plan", planId: "mega" as "growth" })).toEqual({
      error: "This plan or pack doesn't exist.",
    });
  });
});
