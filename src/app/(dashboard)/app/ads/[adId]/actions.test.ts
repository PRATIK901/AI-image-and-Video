import { beforeEach, describe, expect, it, vi } from "vitest";

// retryAd() and editCaptions(): the ad page's server actions. The server code is replaced by fakes.

const state = vi.hoisted(() => ({ outcome: "ok" as string, calls: [] as unknown[][] }));

vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ workspace: { id: "ws-1" } }),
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
  return { CreditError, OrchestratorError, CaptionEditError };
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

const { editCaptions, retryAd } = await import("./actions");
const VARIANT = "00000000-0000-4000-8000-000000000123";

beforeEach(() => {
  state.outcome = "ok";
  state.calls = [];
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
    expect(state.calls).toEqual([["ws-1", VARIANT, ["Dry skin?", ""]]]);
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
