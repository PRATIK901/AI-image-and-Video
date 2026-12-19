import { beforeEach, describe, expect, it, vi } from "vitest";

// "Make more variations": the server checks before any ad is made. The database, credits,
// text check, script writer and orchestrator are fakes.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  project: null as Row | null,
  hooks: [] as (string | null)[],
  allowed: true,
  balance: 1000,
  orders: [] as Row[],
  orchestratorError: null as Error | null,
  written: [] as Row[],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        neq: () => query,
        maybeSingle: async () => ({ data: fake.project, error: null }),
        then: (resolve: (value: unknown) => void) =>
          resolve({
            data: table === "ad_variants" ? fake.hooks.map((hook_text) => ({ hook_text })) : [],
            error: null,
          }),
      };
      return query;
    },
  }),
}));
vi.mock("@/server/llm", () => ({
  moderateText: async () =>
    fake.allowed
      ? { allowed: true, reasons: [] }
      : { allowed: false, reasons: [{ category: "medical_claim", detail: "cures acne" }] },
}));
vi.mock("@/server/credits", () => {
  class CreditError extends Error {
    constructor(readonly code: string) {
      super(code);
    }
  }
  return {
    CreditError,
    getBalance: async () => fake.balance,
    getCreditPrices: async () => ({ hook: { standard: 50, hd: 50, premium: 50 } }),
  };
});
vi.mock("@/server/orchestrator", () => {
  class OrchestratorError extends Error {
    constructor(
      message: string,
      readonly code: string,
    ) {
      super(message);
    }
  }
  return {
    OrchestratorError,
    addHookVariations: async (order: Row) => {
      if (fake.orchestratorError) throw fake.orchestratorError;
      fake.orders.push(order);
      return { variantIds: (order.hooks as string[]).map((_, index) => `new-${index}`) };
    },
  };
});
vi.mock("@/server/script-request", () => ({
  buildScriptRequest: async (_ws: string, settings: Row) => ({ settings }),
}));
vi.mock("@/server/scripts", () => ({
  regenerateHook: async (request: Row, slot: Row) => {
    fake.written.push({ request, slot });
    return { text: "Sticky serums? Not this one.", moderation: { allowed: true, reasons: [] } };
  },
}));

const { orderHookVariations, writeVariationHook } = await import("./variations");
const { OrchestratorError } = await import("@/server/orchestrator");

const CONTEXT = { workspaceId: "ws-1", userId: "user-1" };
const settings = {
  tier: "standard",
  language: "en",
  productId: "00000000-0000-4000-8000-0000000000a1",
  scriptSettings: {
    tone: "fun",
    duration: 20,
    hookStyles: ["problem-solution"],
    offer: "",
    festival: "",
  },
  script: {
    language: "en",
    hooks: [
      { style: "problem-solution", text: "Dry skin?" },
      { style: "unboxing", text: "Look what came today" },
    ],
    selected: [0],
    body: "Try this serum.",
    cta: "Shop now.",
  },
};

beforeEach(() => {
  fake.project = { id: "p1", status: "active", settings, product_id: null, brand_kit_id: null };
  fake.hooks = ["Dry skin?"];
  fake.allowed = true;
  fake.balance = 1000;
  fake.orders = [];
  fake.orchestratorError = null;
  fake.written = [];
});

describe("orderHookVariations", () => {
  it("cleans the hooks and starts them", async () => {
    expect(
      await orderHookVariations(CONTEXT, "p1", ["  Look what   came today ", "", "New one"]),
    ).toEqual({ variantIds: ["new-0", "new-1"] });
    expect(fake.orders).toEqual([
      {
        workspaceId: "ws-1",
        userId: "user-1",
        projectId: "p1",
        hooks: ["Look what came today", "New one"],
        maxAds: 10,
      },
    ]);
  });

  it("refuses empty, repeated, too many and blocked hooks before spending", async () => {
    const refused = (texts: string[]) => orderHookVariations(CONTEXT, "p1", texts);
    await expect(refused(["  "])).rejects.toMatchObject({ code: "EMPTY" });
    await expect(refused(["DRY  skin?"])).rejects.toMatchObject({ code: "DUPLICATE" });
    await expect(refused(["A", "a"])).rejects.toMatchObject({ code: "DUPLICATE" });
    await expect(refused(["1", "2", "3", "4", "5", "6"])).rejects.toMatchObject({
      code: "TOO_MANY",
    });
    await expect(refused(["x".repeat(500)])).rejects.toMatchObject({ code: "TOO_LONG" });
    fake.hooks = Array.from({ length: 9 }, (_, index) => `hook ${index}`);
    await expect(refused(["A", "B"])).rejects.toMatchObject({
      code: "LIMIT",
      message: "This ad can get 1 more version.",
    });
    fake.hooks = ["Dry skin?"];
    fake.allowed = false;
    await expect(refused(["Cures acne overnight"])).rejects.toMatchObject({ code: "BLOCKED" });
    fake.allowed = true;
    fake.balance = 80;
    await expect(refused(["A", "B"])).rejects.toMatchObject({
      code: "NO_CREDITS",
      message: "These variations need 100 credits and you have 80.",
    });
    fake.project = { ...fake.project, status: "draft" };
    await expect(refused(["A"])).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(fake.orders).toEqual([]);
  });

  it("explains the orchestrator's refusals", async () => {
    fake.orchestratorError = new OrchestratorError("Wait until the main ad is ready.", "NOT_READY");
    await expect(orderHookVariations(CONTEXT, "p1", ["A"])).rejects.toMatchObject({
      code: "NOT_READY",
    });
  });
});

describe("writeVariationHook", () => {
  it("writes for the ad's own product and body, avoiding every hook it has", async () => {
    expect(await writeVariationHook("ws-1", "p1", "unboxing", ["In the dialog"])).toEqual({
      text: "Sticky serums? Not this one.",
      moderation: { allowed: true, reasons: [] },
    });
    expect(fake.written[0]).toMatchObject({
      request: { settings: { productId: settings.productId, language: "en", tone: "fun" } },
      slot: {
        style: "unboxing",
        body: "Try this serum.",
        cta: "Shop now.",
        hooks: ["Dry skin?", "Look what came today", "Dry skin?", "In the dialog"],
      },
    });
  });
});
