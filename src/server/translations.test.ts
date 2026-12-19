import { beforeEach, describe, expect, it, vi } from "vitest";

// translateAdScript() and orderTranslation(): the text model, the moderation, credits and the
// orchestrator are fakes.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  project: null as Row | null,
  variant: null as Row | null,
  prompts: [] as string[],
  /** Answers of the text model, in turn. */
  answers: [] as Row[],
  /** Texts moderateText() flags (contains). */
  flagged: [] as string[],
  balance: 500,
  orders: [] as Row[],
  orderError: null as Error | null,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: table === "ad_projects" ? fake.project : fake.variant }),
      };
      return query;
    },
  }),
}));
vi.mock("@/server/llm", () => ({
  checkLength: () => {},
  askJson: async (request: { prompt: string }) => {
    fake.prompts.push(request.prompt);
    return fake.answers.shift();
  },
  moderateText: async (text: string) => {
    const hit = fake.flagged.find((word) => text.includes(word));
    return hit
      ? {
          allowed: false,
          reasons: [{ category: "medical", detail: `"${hit}" is a medical claim` }],
        }
      : { allowed: true, reasons: [] };
  },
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
    getCreditPrices: async () => ({ language: 50 }),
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
    addTranslation: async (order: Row) => {
      if (fake.orderError) throw fake.orderError;
      fake.orders.push(order);
      return { variantId: "t1" };
    },
  };
});

const { orderTranslation, translateAdScript } = await import("./translations");
const orchestrator = await import("@/server/orchestrator");

const P = "00000000-0000-4000-8000-000000000001";
const V = "00000000-0000-4000-8000-000000000002";
const VOICE = "00000000-0000-4000-8000-000000000003";

beforeEach(() => {
  fake.prompts = [];
  fake.flagged = [];
  fake.balance = 500;
  fake.orders = [];
  fake.orderError = null;
  fake.project = {
    id: P,
    status: "active",
    products: { name: "Glow Serum", brand: "Glow" },
    settings: {
      version: 1,
      language: "en",
      script: {
        language: "en",
        hooks: [{ style: "problem-solution", text: "Dry skin?" }],
        selected: [0],
        body: "Glow Serum feels light and soaks in fast.",
        cta: "Tap the link to shop.",
      },
    },
  };
  fake.variant = {
    id: V,
    kind: "original",
    status: "ready",
    hook_text: "Dry skin?",
    language: "english",
  };
  fake.answers = [
    { hook: " Rukhi   skin? ", body: "Glow Serum ekdum halka hai.", cta: "Link pe tap karo." },
  ];
});

describe("translateAdScript", () => {
  it("translates the version's own hook + the body naturally, as data", async () => {
    const result = await translateAdScript("ws", P, V, "hinglish");
    expect(result).toMatchObject({
      hook: "Rukhi skin?",
      body: "Glow Serum ekdum halka hai.",
      cta: "Link pe tap karo.",
      moderation: { allowed: true, reasons: [] },
    });
    expect(result.timing.total).toBeGreaterThan(0);
    const [prompt] = fake.prompts;
    expect(prompt).toContain("from English into Hinglish");
    expect(prompt).toContain('"hook":"Dry skin?"');
    expect(prompt).toContain('"name":"Glow Serum"');
  });

  it("translates once more without the flagged problems", async () => {
    fake.flagged = ["ekdum"];
    fake.answers.push({ hook: "Rukhi skin?", body: "Glow Serum halka hai.", cta: "Tap karo." });
    const result = await translateAdScript("ws", P, V, "hinglish");
    expect(result.body).toBe("Glow Serum halka hai.");
    expect(fake.prompts[1]).toContain('medical: "ekdum" is a medical claim');
  });

  it("refuses the same language, unfinished versions and translations", async () => {
    await expect(translateAdScript("ws", P, V, "en")).rejects.toMatchObject({ code: "LANGUAGE" });
    fake.variant!.status = "rendering";
    await expect(translateAdScript("ws", P, V, "hi")).rejects.toMatchObject({ code: "NOT_READY" });
    fake.variant!.kind = "translation";
    await expect(translateAdScript("ws", P, V, "hi")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(fake.prompts).toEqual([]);
  });
});

describe("orderTranslation", () => {
  const order = (extra: Row = {}) => ({
    projectId: P,
    variantId: V,
    language: "hi" as const,
    voiceId: VOICE,
    hook: " रूखी  त्वचा? ",
    body: "यह सीरम हल्का है।",
    cta: "अभी खरीदें।",
    ...extra,
  });
  const context = { workspaceId: "ws", userId: "u" };

  it("tidies the edited text and starts the translation", async () => {
    expect(await orderTranslation(context, order())).toEqual({ variantId: "t1" });
    expect(fake.orders[0]).toMatchObject({
      workspaceId: "ws",
      sourceVariantId: V,
      language: "hi",
      voiceId: VOICE,
      hook: "रूखी त्वचा?",
      maxTranslations: 12,
    });
  });

  it("checks the text, the rules and the credits before spending", async () => {
    await expect(orderTranslation(context, order({ cta: " " }))).rejects.toMatchObject({
      code: "EMPTY",
    });
    await expect(
      orderTranslation(context, order({ body: "x".repeat(1501) })),
    ).rejects.toMatchObject({ code: "TOO_LONG" });
    fake.flagged = ["हल्का"];
    await expect(orderTranslation(context, order())).rejects.toMatchObject({ code: "BLOCKED" });
    fake.flagged = [];
    fake.balance = 49;
    await expect(orderTranslation(context, order())).rejects.toMatchObject({ code: "NO_CREDITS" });
    expect(fake.orders).toEqual([]);
  });

  it("explains the orchestrator's refusals", async () => {
    fake.orderError = new orchestrator.OrchestratorError("Already in Hindi.", "DUPLICATE");
    await expect(orderTranslation(context, order())).rejects.toMatchObject({
      code: "DUPLICATE",
      message: "Already in Hindi.",
    });
  });
});
