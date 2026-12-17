import { beforeEach, describe, expect, it, vi } from "vitest";

// credits.ts is server-only and talks to Supabase: replace both with stand-ins.
vi.mock("server-only", () => ({}));

const supabase = vi.hoisted(() => ({
  rpcResult: { data: null as unknown, error: null as unknown },
  rpcCalls: [] as [string, unknown][],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    rpc: (name: string, args: unknown) => {
      supabase.rpcCalls.push([name, args]);
      const result = Promise.resolve(supabase.rpcResult);
      return Object.assign(result, { single: () => result });
    },
  }),
}));

// The catalog as the seed script writes it (only the fields pricing needs).
const catalog = vi.hoisted(() => {
  const avatar = (slug: string, credits: number) => ({
    slug,
    credits,
    credits_per_hook: 50,
    enabled: true,
  });
  const seeded = [
    { tier: "standard", avatar: avatar("flashtalk", 200) },
    { tier: "hd", avatar: avatar("kling-avatar-v2-standard", 400) },
    { tier: "premium", avatar: avatar("kling-avatar-v2-pro", 1000) },
  ];
  return {
    seeded,
    presets: seeded,
    lipsync: [{ type: "lipsync", credits: 50, sort_order: 40, enabled: true }],
  };
});

vi.mock("@/server/models", () => ({
  getTierPresets: async () => catalog.presets,
  getEnabledModels: async () => catalog.lipsync,
}));

const { CreditError, estimateCredits, reserveCredits } = await import("@/server/credits");

beforeEach(() => {
  catalog.presets = catalog.seeded;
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
    catalog.presets = catalog.seeded.map((preset) =>
      preset.tier === "premium"
        ? { ...preset, avatar: { ...preset.avatar, credits: 900 } }
        : preset,
    );
    const estimate = await estimateCredits({
      tier: "premium",
      variations: 1,
      extraHooks: 0,
      languages: ["english"],
    });
    expect(estimate.total).toBe(900);
  });

  it("rejects an invalid order before asking the database", async () => {
    catalog.presets = [];
    // A ZodError (invalid order), not "No model preset" (which would mean it asked the database)
    await expect(
      estimateCredits({ tier: "standard", variations: 0, extraHooks: 0, languages: ["english"] }),
    ).rejects.toMatchObject({ name: "ZodError" });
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
