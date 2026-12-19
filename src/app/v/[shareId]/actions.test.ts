import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  filed: [] as Record<string, unknown>[],
  fail: null as Error | null,
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
}));
vi.mock("@/server/reports", () => {
  class ReportError extends Error {}
  return {
    ReportError,
    fileShareReport: async (report: Record<string, unknown>) => {
      if (state.fail) throw state.fail;
      state.filed.push(report);
      return { id: "rep-1" };
    },
  };
});

const { reportAd } = await import("./actions");
const { ReportError } = await import("@/server/reports");
const input = {
  shareId: "abcdefghijklmnopqrstuv",
  variantId: null,
  reason: "sexual_content" as const,
  details: "  not ok  ",
  email: "viewer@example.com",
};

beforeEach(() => {
  state.filed = [];
  state.fail = null;
});

describe("reportAd", () => {
  it("files the report with the visitor's first IP", async () => {
    expect(await reportAd(input)).toEqual({ ok: true });
    expect(state.filed).toEqual([{ ...input, details: "not ok", ip: "203.0.113.7" }]);
  });

  it("asks for a real email and ignores bots that fill the hidden field", async () => {
    expect(await reportAd({ ...input, email: "nope" })).toEqual({
      error: "Please enter a real email address, so we can follow up.",
    });
    expect(await reportAd({ ...input, website: "spam.example" })).toEqual({ ok: true });
    expect(state.filed).toEqual([]);
  });

  it("passes on the server's explanation", async () => {
    state.fail = new ReportError("This ad isn't shared any more.", "AD_NOT_FOUND");
    expect(await reportAd(input)).toEqual({ error: "This ad isn't shared any more." });
  });
});
