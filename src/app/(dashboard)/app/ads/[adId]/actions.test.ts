import { beforeEach, describe, expect, it, vi } from "vitest";

// retryAd(): the Retry button's server action. The orchestrator is replaced by a fake.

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
  return { CreditError, OrchestratorError };
});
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

const { retryAd } = await import("./actions");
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
