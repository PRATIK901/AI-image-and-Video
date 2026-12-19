import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ScriptRequest } from "@/server/scripts";

// Stand-ins: the current workspace's product and brand kits, and the script writer.
vi.mock("server-only", () => ({}));
const limit = vi.hoisted(() => ({ busy: null as string | null, actions: [] as string[] }));
vi.mock("@/server/rate-limit", () => ({
  slowDownFor: async (action: string) => (limit.actions.push(action), limit.busy),
}));

const WS = "11111111-1111-4111-8111-111111111111";
const PRODUCT = "00000000-0000-4000-8000-000000000081";
const KIT_A = "00000000-0000-4000-8000-0000000000a1";
const KIT_B = "00000000-0000-4000-8000-0000000000b1";

const state = vi.hoisted(() => ({
  product: null as Record<string, unknown> | null,
  productLookups: [] as [string, string][],
  requests: [] as unknown[],
  failure: null as Error | null,
}));

vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ user: { id: "user-1" }, workspace: { id: WS, currency: "INR" } }),
  getProduct: async (workspaceId: string, productId: string) => {
    state.productLookups.push([workspaceId, productId]);
    return productId === PRODUCT ? state.product : null;
  },
  listBrandKits: async () => [
    {
      id: KIT_A,
      name: "Glow Labs",
      is_default: false,
      cta_text: "Buy now",
      website_url: null,
      instagram_handle: null,
    },
    {
      id: KIT_B,
      name: "Glow Festive",
      is_default: true,
      cta_text: "Shop now",
      website_url: "https://glowlabs.in",
      instagram_handle: "glowlabs",
    },
  ],
}));
vi.mock("@/server/moderation", () => ({
  checkText: async (text: string) =>
    /guaranteed/i.test(text)
      ? { allowed: false, reasons: [], message: `Blocked: ${text}` }
      : { allowed: true },
}));
vi.mock("@/server/scripts", () => ({
  generateScripts: async (request: unknown) => {
    state.requests.push(request);
    if (state.failure) throw state.failure;
    return {
      hooks: [],
      body: "Body",
      cta: "CTA",
      timings: [],
      moderation: { allowed: true, reasons: [] },
      regenerated: false,
    };
  },
  regenerateHook: async (request: unknown, slot: unknown) => {
    state.requests.push({ request, slot });
    if (state.failure) throw state.failure;
    return { text: "New hook", moderation: { allowed: true, reasons: [] }, regenerated: false };
  },
}));

const { writeScripts, writeNewHook } = await import("./actions");
const { ProviderError } = await import("@/lib/providers/types");

const settings = {
  productId: PRODUCT,
  brandKitId: "",
  language: "hinglish" as const,
  tone: "desi" as const,
  duration: 30 as const,
  hookStyles: ["pov" as const, "pov" as const, "unboxing" as const],
  offer: "  ",
  festival: "",
};

beforeEach(() => {
  state.product = {
    id: PRODUCT,
    name: "Vitamin C Serum",
    brand: "Glow Labs",
    description: "A light serum.",
    price: 599,
    currency: "INR",
    benefits: ["Brighter-looking skin"],
    target_customer: "Busy people",
    pain_points: ["Dull skin"],
  };
  state.productLookups = [];
  state.requests = [];
  state.failure = null;
});

describe("writeScripts", () => {
  it("asks people who write too many scripts to slow down", async () => {
    limit.busy = "Slow down a little: wait about 5 minutes.";
    expect(await writeScripts(settings)).toEqual({
      error: "Slow down a little: wait about 5 minutes.",
    });
    expect(state.requests).toEqual([]);
    limit.busy = null;
    expect(limit.actions).toEqual(["script"]);
    limit.actions = [];
  });

  it("checks the user's offer and festival before writing", async () => {
    expect(await writeScripts({ ...settings, offer: "Guaranteed results" })).toEqual({
      error: "Blocked: Guaranteed results",
    });
    expect(state.requests).toEqual([]);
    expect(
      await writeScripts({ ...settings, offer: "Flat 20% off", festival: "Diwali" }),
    ).toHaveProperty("script");
  });

  it("writes from the workspace's product and default brand kit", async () => {
    const result = await writeScripts(settings);
    expect(result).toHaveProperty("script.body", "Body");
    expect(state.productLookups).toEqual([[WS, PRODUCT]]);
    expect(state.requests[0]).toEqual({
      product: {
        name: "Vitamin C Serum",
        brand: "Glow Labs",
        description: "A light serum.",
        price: 599,
        currency: "INR",
        benefits: ["Brighter-looking skin"],
        targetCustomer: "Busy people",
        painPoints: ["Dull skin"],
      },
      brandKit: {
        name: "Glow Festive",
        ctaText: "Shop now",
        website: "https://glowlabs.in",
        instagram: "glowlabs",
      },
      language: "hinglish",
      tone: "desi",
      duration: 30,
      hookStyles: ["pov", "unboxing"], // repeats removed
      offer: null, // blank = none
      festival: null,
    } satisfies ScriptRequest);
  });

  it("uses the brand kit the user picked", async () => {
    await writeScripts({ ...settings, brandKitId: KIT_A });
    expect(state.requests[0]).toMatchObject({
      brandKit: { name: "Glow Labs", ctaText: "Buy now" },
    });
  });

  it("refuses bad settings and products from elsewhere", async () => {
    expect(await writeScripts({ ...settings, hookStyles: [] })).toEqual({
      error: "Pick at least one hook style.",
    });
    expect(await writeScripts({ ...settings, duration: 45 as never })).toEqual({
      error: "Pick 15, 20 or 30 seconds.",
    });
    expect(
      await writeScripts({ ...settings, productId: "00000000-0000-4000-8000-000000000099" }),
    ).toEqual({
      error: "This product doesn't exist any more. Please pick another one.",
    });
    expect(state.requests).toEqual([]);
  });

  it("explains writer problems in plain words", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.failure = new Error("Environment variable OPENROUTER_API_KEY is not set up correctly");
    expect(await writeScripts(settings)).toEqual({
      error: "The script writer isn't set up yet (the text model's API key is missing).",
    });
    state.failure = new ProviderError("openrouter", "busy", 429);
    expect(await writeScripts(settings)).toEqual({
      error: "The script writer is busy right now. Please try again in a minute.",
    });
  });
});

describe("writeNewHook", () => {
  it("writes one hook in the card's style, for the current body", async () => {
    const result = await writeNewHook({
      ...settings,
      style: "unboxing",
      hooks: ["One", "Two"],
      body: "The body.",
      cta: "Shop now.",
    });
    expect(result).toEqual({ text: "New hook", moderation: { allowed: true, reasons: [] } });
    expect(state.requests[0]).toMatchObject({
      request: { language: "hinglish", product: { name: "Vitamin C Serum" } },
      slot: { style: "unboxing", hooks: ["One", "Two"], body: "The body.", cta: "Shop now." },
    });
  });
});
