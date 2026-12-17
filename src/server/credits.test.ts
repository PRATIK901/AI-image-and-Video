import { beforeEach, describe, expect, it, vi } from "vitest";

// credits.ts is server-only and talks to Supabase: replace both with stand-ins.
vi.mock("server-only", () => ({}));

const supabase = vi.hoisted(() => ({
  models: [] as unknown[],
  rpcResult: { data: null as unknown, error: null as unknown },
  rpcCalls: [] as [string, unknown][],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    // from("models").select(…).eq(…).in(…) → the fake model rows
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        in: () => Promise.resolve({ data: supabase.models, error: null }),
      };
      return query;
    },
    rpc: (name: string, args: unknown) => {
      supabase.rpcCalls.push([name, args]);
      const result = Promise.resolve(supabase.rpcResult);
      return Object.assign(result, { single: () => result });
    },
  }),
}));

const { CreditError, estimateCredits, reserveCredits } = await import("@/server/credits");

const seededModels = [
  {
    type: "avatar",
    tier: "standard",
    credits: 200,
    credits_per_hook: 50,
    sort_order: 10,
    enabled: true,
  },
  { type: "avatar", tier: "hd", credits: 400, credits_per_hook: 50, sort_order: 20, enabled: true },
  {
    type: "avatar",
    tier: "premium",
    credits: 1000,
    credits_per_hook: 50,
    sort_order: 30,
    enabled: true,
  },
  {
    type: "lipsync",
    tier: null,
    credits: 50,
    credits_per_hook: null,
    sort_order: 40,
    enabled: true,
  },
];

beforeEach(() => {
  supabase.models = seededModels;
  supabase.rpcCalls = [];
});

describe("estimateCredits", () => {
  it("prices an order from the models table", async () => {
    const estimate = await estimateCredits({
      tier: "hd",
      variations: 2,
      extraHooks: 2,
      languages: ["english", "hindi"],
    });
    // 2 HD ads (800) + 4 hooks (200) + 6 videos in Hindi (300)
    expect(estimate.total).toBe(1300);
  });

  it("follows price changes in the database", async () => {
    supabase.models = seededModels.map((m) => (m.tier === "premium" ? { ...m, credits: 900 } : m));
    const estimate = await estimateCredits({
      tier: "premium",
      variations: 1,
      extraHooks: 0,
      languages: ["english"],
    });
    expect(estimate.total).toBe(900);
  });

  it("rejects an invalid order before asking the database", async () => {
    supabase.models = [];
    await expect(
      estimateCredits({ tier: "standard", variations: 0, extraHooks: 0, languages: ["english"] }),
    ).rejects.toThrow();
  });
});

describe("reserveCredits", () => {
  it("returns the new balance and the watermark flag", async () => {
    supabase.rpcResult = {
      data: { ledger_id: "ledger-1", balance: 400, watermark: true },
      error: null,
    };
    await expect(
      reserveCredits({ workspaceId: "ws-1", amount: 200, jobId: "job-1" }),
    ).resolves.toEqual({ ledgerId: "ledger-1", balance: 400, watermark: true });
    expect(supabase.rpcCalls).toEqual([
      ["reserve_credits", { p_workspace_id: "ws-1", p_amount: 200, p_job_id: "job-1" }],
    ]);
  });

  it("turns a database error into a CreditError with its code", async () => {
    supabase.rpcResult = {
      data: null,
      error: {
        message: "INSUFFICIENT_CREDITS",
        details: "This needs 200 credits, but the balance is 150.",
        hint: "",
        code: "P0001",
      },
    };
    const error = await reserveCredits({ workspaceId: "ws-1", amount: 200, jobId: "job-1" }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(CreditError);
    expect(error).toMatchObject({
      code: "INSUFFICIENT_CREDITS",
      message: "This needs 200 credits, but the balance is 150.",
    });
  });
});
