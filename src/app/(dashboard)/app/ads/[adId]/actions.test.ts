import { beforeEach, describe, expect, it, vi } from "vitest";

// The ad page's server actions: retry, captions, variations, share, rename, duplicate, delete. The server code is replaced by fakes.

const state = vi.hoisted(() => ({ outcome: "ok" as string, calls: [] as unknown[][] }));

const limit = vi.hoisted(() => ({ busy: null as string | null, actions: [] as string[] }));
vi.mock("@/server/rate-limit", () => ({
  slowDownFor: async (action: string) => (limit.actions.push(action), limit.busy),
}));
vi.mock("@/server/analytics", () => ({
  track: async (input: unknown) => void state.calls.push(["track", input]),
}));
vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ user: { id: "user-1" }, workspace: { id: "ws-1" } }),
}));
const errors = vi.hoisted(() => {
  class CreditError extends Error {
    constructor(readonly code: string) {
      super(code);
    }
  }
  class OrchestratorError extends Error {
    constructor(
      message: string,
      readonly code: string,
    ) {
      super(message);
    }
  }
  class CaptionEditError extends Error {
    constructor(
      message: string,
      readonly code: string,
    ) {
      super(message);
    }
  }
  class VariationError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  class AdActionError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  class TranslationError extends AdActionError {}
  return {
    CreditError,
    OrchestratorError,
    CaptionEditError,
    VariationError,
    AdActionError,
    TranslationError,
  };
});
vi.mock("@/server/captions", () => ({
  CaptionEditError: errors.CaptionEditError,
  editAdCaptions: async (...args: unknown[]) => {
    state.calls.push(args);
    if (state.outcome === "limit") throw new errors.CaptionEditError("Too many", "LIMIT");
    if (state.outcome === "boom") throw new Error("database down");
  },
}));
vi.mock("@/server/credits", () => ({ CreditError: errors.CreditError }));
vi.mock("@/server/ads", () => ({
  AD_NAME_MAX: 120,
  AdActionError: errors.AdActionError,
  shareAd: async (...args: unknown[]) => (state.calls.push(["share", ...args]), "https://x/v/abc"),
  stopSharingAd: async (...args: unknown[]) => void state.calls.push(["stop", ...args]),
  renameAd: async (...args: unknown[]) => {
    state.calls.push(["rename", ...args]);
    if (state.outcome === "invalid")
      throw new errors.AdActionError("INVALID", "Use 1 to 120 letters.");
    return "New name";
  },
  duplicateAd: async (...args: unknown[]) => (state.calls.push(["duplicate", ...args]), "draft-9"),
  deleteAd: async (...args: unknown[]) => {
    state.calls.push(["delete", ...args]);
    if (state.outcome === "busy") throw new errors.AdActionError("BUSY", "Still being made.");
    if (state.outcome === "boom") throw new Error("R2 down");
    return { files: 3 };
  },
}));
vi.mock("@/server/script-request", () => ({ writerProblem: () => "The writer is busy." }));
vi.mock("@/server/translations", () => ({
  TranslationError: errors.TranslationError,
  translateAdScript: async (...args: unknown[]) => {
    state.calls.push(["translate", ...args]);
    if (state.outcome === "boom") throw new Error("model down");
    return {
      hook: "Rukhi skin?",
      body: "Yeh serum try karo.",
      cta: "Abhi kharido.",
      timing: { total: 6 },
      moderation: { allowed: true, reasons: [] },
    };
  },
  orderTranslation: async (...args: unknown[]) => {
    state.calls.push(["order", ...args]);
    if (state.outcome === "no-credits") {
      throw new errors.TranslationError("NO_CREDITS", "A translation needs 50 credits.");
    }
    return { variantId: "t1" };
  },
}));
vi.mock("@/server/variations", () => ({
  VariationError: errors.VariationError,
  writeVariationHook: async (...args: unknown[]) => {
    state.calls.push(args);
    if (state.outcome === "boom") throw new Error("model down");
    return { text: "New hook", moderation: { allowed: true, reasons: [] } };
  },
  orderHookVariations: async (...args: unknown[]) => {
    state.calls.push(args);
    if (state.outcome === "credits") {
      throw new errors.VariationError("NO_CREDITS", "These variations need 100 credits.");
    }
    if (state.outcome === "boom") throw new Error("database down");
    return { variantIds: ["a", "b"] };
  },
}));
vi.mock("@/server/orchestrator", () => ({
  OrchestratorError: errors.OrchestratorError,
  retryVariant: async (...args: unknown[]) => {
    state.calls.push(args);
    if (state.outcome === "credits") throw new errors.CreditError("INSUFFICIENT_CREDITS");
    if (state.outcome === "done") throw new errors.OrchestratorError("x", "NOTHING_TO_RETRY");
    if (state.outcome === "boom") throw new Error("database down");
    return { retried: 2 };
  },
}));

const {
  duplicate,
  editCaptions,
  makeTranslation,
  makeVariations,
  remove,
  rename,
  retryAd,
  shareLink,
  stopSharing,
  translateScript,
  writeHook,
} = await import("./actions");
const VARIANT = "00000000-0000-4000-8000-000000000123";

beforeEach(() => {
  state.outcome = "ok";
  state.calls = [];
  limit.busy = null;
  limit.actions = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("retryAd", () => {
  it("retries the ad inside the user's workspace", async () => {
    expect(await retryAd(VARIANT)).toEqual({ ok: true });
    expect(state.calls).toEqual([["ws-1", VARIANT]]);
  });

  it("refuses a bad id without calling anything", async () => {
    expect(await retryAd("nope")).toEqual({ error: "This ad doesn't exist." });
    expect(state.calls).toEqual([]);
  });

  it("asks people who go too fast to slow down", async () => {
    limit.busy = "Slow down a little: wait about 5 minutes.";
    expect(await retryAd(VARIANT)).toEqual({ error: "Slow down a little: wait about 5 minutes." });
    expect(state.calls).toEqual([]);
    expect(limit.actions).toEqual(["generate"]);
  });

  it("explains missing credits, and treats an already retried ad as done", async () => {
    state.outcome = "credits";
    expect(await retryAd(VARIANT)).toMatchObject({ needsCredits: true });
    state.outcome = "done";
    expect(await retryAd(VARIANT)).toEqual({ ok: true });
    state.outcome = "boom";
    expect(await retryAd(VARIANT)).toMatchObject({
      error: expect.stringContaining("Couldn't retry"),
    });
  });
});

describe("editCaptions", () => {
  it("saves the lines for the user's workspace", async () => {
    expect(await editCaptions(VARIANT, ["Dry skin?", ""])).toEqual({ ok: true });
    expect(state.calls).toEqual([["ws-1", VARIANT, ["Dry skin?", ""], "user-1"]]);
  });

  it("refuses bad input and passes on the server's reason", async () => {
    expect(await editCaptions("nope", ["x"])).toMatchObject({ error: expect.any(String) });
    expect(await editCaptions(VARIANT, ["x".repeat(500)])).toMatchObject({
      error: expect.any(String),
    });
    expect(state.calls).toEqual([]);
    state.outcome = "limit";
    expect(await editCaptions(VARIANT, ["x"])).toEqual({ error: "Too many" });
    state.outcome = "boom";
    expect(await editCaptions(VARIANT, ["x"])).toMatchObject({
      error: expect.stringContaining("Couldn't save"),
    });
  });
});

describe("writeHook / makeVariations", () => {
  const PROJECT = "00000000-0000-4000-8000-000000000456";

  it("writes a hook for the user's own ad", async () => {
    expect(await writeHook(PROJECT, "unboxing", ["Dry skin?"])).toMatchObject({
      text: "New hook",
    });
    expect(state.calls).toEqual([["ws-1", PROJECT, "unboxing", ["Dry skin?"]]]);
    expect(await writeHook(PROJECT, "made-up-style", [])).toMatchObject({
      error: expect.any(String),
    });
    state.outcome = "boom";
    expect(await writeHook(PROJECT, "unboxing", [])).toEqual({ error: "The writer is busy." });
  });

  it("starts the chosen hooks, and explains missing credits", async () => {
    expect(await makeVariations(PROJECT, ["A", "B"])).toEqual({ ok: true, added: 2 });
    expect(state.calls).toEqual([[{ workspaceId: "ws-1", userId: "user-1" }, PROJECT, ["A", "B"]]]);
    expect(await makeVariations(PROJECT, [])).toMatchObject({ error: "Pick 1 to 5 hooks." });
    expect(await makeVariations("nope", ["A"])).toMatchObject({ error: expect.any(String) });
    state.outcome = "credits";
    expect(await makeVariations(PROJECT, ["A", "B"])).toEqual({
      error: "These variations need 100 credits.",
      needsCredits: true,
    });
    state.outcome = "boom";
    expect(await makeVariations(PROJECT, ["A"])).toMatchObject({
      error: expect.stringContaining("Couldn't start"),
    });
  });
});

describe("share / rename / duplicate / remove", () => {
  const PROJECT = "00000000-0000-4000-8000-000000000456";

  it("shares and unshares the user's ad", async () => {
    expect(await shareLink(PROJECT)).toEqual({ url: "https://x/v/abc" });
    expect(await stopSharing(PROJECT)).toEqual({ ok: true });
    expect(state.calls).toEqual([
      ["share", "ws-1", PROJECT],
      ["track", { event: "share", userId: "user-1", properties: {} }],
      ["stop", "ws-1", PROJECT],
    ]);
    expect(await shareLink("nope")).toMatchObject({ error: expect.any(String) });
  });

  it("renames, passing on the reason a name is refused", async () => {
    expect(await rename(PROJECT, "New name")).toEqual({ name: "New name" });
    state.outcome = "invalid";
    expect(await rename(PROJECT, " ")).toEqual({ error: "Use 1 to 120 letters." });
    expect(await rename(PROJECT, "x".repeat(500))).toMatchObject({ error: expect.any(String) });
  });

  it("returns where the copy opens, and says when the ad is deleted", async () => {
    expect(await duplicate(PROJECT)).toEqual({ href: "/app/create?draft=draft-9" });
    expect(state.calls).toContainEqual(["duplicate", "ws-1", "user-1", PROJECT]);
    expect(await remove(PROJECT)).toEqual({ ok: true });
    state.outcome = "busy";
    expect(await remove(PROJECT)).toEqual({ error: "Still being made." });
    state.outcome = "boom";
    expect(await remove(PROJECT)).toMatchObject({
      error: expect.stringContaining("Couldn't delete"),
    });
  });
});

describe("translate / makeTranslation", () => {
  const PROJECT = "00000000-0000-4000-8000-000000000456";
  const VARIANT = "00000000-0000-4000-8000-000000000457";
  const VOICE = "00000000-0000-4000-8000-000000000458";

  it("returns the text model's translation for the user to edit", async () => {
    expect(await translateScript(PROJECT, VARIANT, "hinglish")).toMatchObject({
      hook: "Rukhi skin?",
    });
    expect(state.calls).toContainEqual(["translate", "ws-1", PROJECT, VARIANT, "hinglish"]);
    expect(await translateScript(PROJECT, VARIANT, "tamil")).toEqual({
      error: "Pick a language to translate into.",
    });
    state.outcome = "boom";
    expect(await translateScript(PROJECT, VARIANT, "hi")).toMatchObject({
      error: expect.any(String),
    });
  });

  it("starts the translated version, or says what's missing", async () => {
    const order = {
      projectId: PROJECT,
      variantId: VARIANT,
      language: "hi" as const,
      voiceId: VOICE,
      hook: "Hook",
      body: "Body",
      cta: "CTA",
    };
    expect(await makeTranslation(order)).toEqual({ ok: true });
    expect(state.calls).toContainEqual(["order", { workspaceId: "ws-1", userId: "user-1" }, order]);
    expect(await makeTranslation({ ...order, voiceId: "nope" })).toMatchObject({
      error: expect.any(String),
    });
    state.outcome = "no-credits";
    expect(await makeTranslation(order)).toEqual({
      error: "A translation needs 50 credits.",
      needsCredits: true,
    });
  });
});
