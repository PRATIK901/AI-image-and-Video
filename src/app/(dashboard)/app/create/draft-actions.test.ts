import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins for the workspace, the database helpers, credits, the content check and the
// orchestrator: these tests check the decisions the actions make.
vi.mock("server-only", () => ({}));
const limit = vi.hoisted(() => ({ busy: null as string | null, actions: [] as string[] }));
vi.mock("@/server/rate-limit", () => ({
  slowDownFor: async (action: string) => (limit.actions.push(action), limit.busy),
}));

const WS = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const PROJECT = "00000000-0000-4000-8000-000000000171";
const PRODUCT = "00000000-0000-4000-8000-000000000081";
const PRESENTER = "00000000-0000-4000-8000-0000000000f1";
const VOICE = "00000000-0000-4000-8000-0000000000a1";
const KIT = "00000000-0000-4000-8000-0000000000b1";

const state = vi.hoisted(() => ({
  trialOnly: false,
  balance: 5000,
  presenterLanguages: ["english", "hindi", "hinglish"],
  voiceLanguage: "hinglish",
  photos: 2,
  allowed: true,
  draftExists: true,
  started: [] as unknown[],
  saved: [] as unknown[],
  alreadyStarted: false,
  /** "down": the content check can't run */
  moderation: "up" as "up" | "down",
  checked: [] as string[],
}));

vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ user: { id: USER }, workspace: { id: WS, currency: "INR" } }),
  listBrandKits: async () => [
    {
      id: KIT,
      name: "Glow Labs",
      cta_text: "Grab yours",
      website_url: "https://glowlabs.in",
      instagram_handle: "glow.labs",
    },
  ],
}));
vi.mock("@/server/drafts", () => ({
  getProductName: async (_ws: string, id: string) => (id === PRODUCT ? "Glow Serum" : null),
  countProductPhotos: async () => state.photos,
  getAdPresenter: async (id: string) =>
    id === PRESENTER ? { id, name: "Aanya", languages: state.presenterLanguages } : null,
  getAdVoice: async (id: string) => (id === VOICE ? { id, language: state.voiceLanguage } : null),
  insertDraft: async (_ws: string, _user: string, fields: unknown) => {
    state.saved.push(fields);
    return PROJECT;
  },
  updateDraft: async (_ws: string, _id: string, fields: unknown) => {
    state.saved.push(fields);
    return state.draftExists;
  },
  deleteDraftRow: async () => {},
}));
vi.mock("@/server/credits", () => ({
  getBalance: async () => state.balance,
  hasTrialOnly: async () => state.trialOnly,
  estimateCredits: async (order: { tier: string; extraHooks: number }) => {
    const ad = { standard: 200, hd: 400, premium: 1000 }[order.tier]!;
    return { total: ad + order.extraHooks * 50, lines: [] };
  },
}));
vi.mock("@/server/llm", () => ({
  moderateText: async (text: string) => {
    if (state.moderation === "down") throw new Error("OpenRouter is down");
    state.checked.push(text);
    return state.allowed
      ? { allowed: true, reasons: [] }
      : { allowed: false, reasons: [{ category: "medical_claim", detail: "Cures acne" }] };
  },
}));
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
    startAdGeneration: async (order: unknown) => {
      if (state.alreadyStarted) throw new OrchestratorError("started", "ALREADY_STARTED");
      state.started.push(order);
      return { variantIds: [] };
    },
  };
});

const { generateAd, priceDraft, saveDraft } = await import("./draft-actions");
const { adOrder, readAdDraft } = await import("@/lib/ad-draft");

const draft = {
  productId: PRODUCT,
  language: "hinglish",
  script: {
    language: "hinglish",
    hooks: [
      { style: "pov", text: "POV: serum jo sticky nahi hai." },
      { style: "unboxing", text: "Unboxing my new serum." },
    ],
    selected: [0, 1],
    body: "Light hai.",
    cta: "Shop now.",
  },
  presenterId: PRESENTER,
  voiceId: VOICE,
  tier: "premium",
  brandKitId: KIT,
};

beforeEach(() => {
  Object.assign(state, {
    trialOnly: false,
    balance: 5000,
    presenterLanguages: ["english", "hindi", "hinglish"],
    voiceLanguage: "hinglish",
    photos: 2,
    allowed: true,
    draftExists: true,
    started: [],
    saved: [],
    alreadyStarted: false,
    moderation: "up",
    checked: [],
  });
});

describe("saveDraft", () => {
  it("creates a draft named after the product, then updates it", async () => {
    expect(await saveDraft(null, draft)).toEqual({ projectId: PROJECT });
    expect(state.saved[0]).toMatchObject({ name: "Glow Serum ad", settings: { tier: "premium" } });
    expect(await saveDraft(PROJECT, { step: 2 })).toEqual({ projectId: PROJECT });
    expect(state.saved[1]).toMatchObject({ name: "Untitled ad", settings: { step: 2 } });
  });

  it("says when the draft is gone", async () => {
    state.draftExists = false;
    expect(await saveDraft(PROJECT, draft)).toHaveProperty("error");
    expect(await saveDraft("nope", draft)).toEqual({ error: "This draft doesn't exist." });
  });
});

describe("priceDraft", () => {
  it("prices the draft (main ad + one hook variation)", async () => {
    expect(await priceDraft(adOrder(readAdDraft(draft)))).toEqual({
      estimate: { total: 1050, lines: [] },
      balance: 5000,
      trialOnly: false,
    });
  });

  it("prices trial workspaces as Standard", async () => {
    state.trialOnly = true;
    expect(await priceDraft(adOrder(readAdDraft(draft)))).toMatchObject({
      estimate: { total: 250 },
      trialOnly: true,
    });
  });

  it("refuses an invalid order", async () => {
    expect(await priceDraft({ tier: "premium", variations: 0 })).toHaveProperty("error");
  });
});

describe("generateAd", () => {
  it("asks people who start too many ads to slow down", async () => {
    limit.busy = "Slow down a little.";
    expect(await generateAd(PROJECT, draft)).toEqual({ error: "Slow down a little." });
    expect(state.started).toEqual([]);
    limit.busy = null;
    expect(limit.actions).toEqual(["generate"]);
  });

  it("starts the ad and opens its status page", async () => {
    expect(await generateAd(PROJECT, draft)).toEqual({ href: `/app/ads/${PROJECT}` });
    expect(state.started).toEqual([
      expect.objectContaining({
        workspaceId: WS,
        userId: USER,
        projectId: PROJECT,
        watermarked: false,
        draft: expect.objectContaining({ tier: "premium", step: 7 }),
      }),
    ]);
  });

  it("asks for a product photo when B-roll is on", async () => {
    state.photos = 0;
    expect(await generateAd(PROJECT, draft)).toMatchObject({ step: 5 });
    expect(await generateAd(PROJECT, { ...draft, broll: false })).toHaveProperty("href");
  });

  it("forces Standard and a watermark on trial credits", async () => {
    state.trialOnly = true;
    expect(await generateAd(PROJECT, draft)).toHaveProperty("href");
    expect(state.started[0]).toMatchObject({ watermarked: true, draft: { tier: "standard" } });
  });

  it("sends the user back to the step that needs work", async () => {
    expect(await generateAd(PROJECT, { ...draft, voiceId: null })).toEqual({
      error: "Pick a voice.",
      step: 4,
    });
    state.presenterLanguages = ["english"];
    expect(await generateAd(PROJECT, draft)).toMatchObject({ step: 3 });
    state.presenterLanguages = ["hinglish"];
    state.voiceLanguage = "hindi";
    expect(await generateAd(PROJECT, draft)).toMatchObject({ step: 4 });
    expect(state.started).toEqual([]);
  });

  it("refuses scripts that break the content rules", async () => {
    state.allowed = false;
    expect(await generateAd(PROJECT, draft)).toMatchObject({
      step: 2,
      flags: [{ category: "medical_claim", detail: "Cures acne" }],
    });
    expect(state.started).toEqual([]);
  });

  it("checks the brand kit's end-card words with the script", async () => {
    await generateAd(PROJECT, { ...draft, endCard: true, endCardText: "Order today" });
    for (const words of [
      "Order today",
      "Glow Labs",
      "Grab yours",
      "https://glowlabs.in",
      "glow.labs",
    ]) {
      expect(state.checked.join("\n")).toContain(words);
    }
    state.checked = [];
    await generateAd(PROJECT, { ...draft, endCard: false });
    expect(state.checked.join("\n")).not.toContain("Grab yours");
  });

  it("refuses to start an ad when the content check can't run", async () => {
    state.moderation = "down";
    expect(await generateAd(PROJECT, draft)).toEqual({
      error: "Couldn't check the script right now. Please try again in a minute.",
    });
    expect(state.started).toEqual([]);
  });

  it("refuses when the balance is too low", async () => {
    state.balance = 900;
    expect(await generateAd(PROJECT, draft)).toEqual({
      error: "This ad needs 1050 credits and you have 900.",
      needsCredits: true,
    });
  });

  it("opens the status page when the ad was already started", async () => {
    state.alreadyStarted = true;
    expect(await generateAd(PROJECT, draft)).toHaveProperty("href");
  });
});
