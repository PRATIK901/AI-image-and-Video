import { beforeEach, describe, expect, it, vi } from "vitest";

// POST /api/worker/safety-check, with checkRenderPoster replaced by a stand-in.

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  answer: { result: "checked", allowed: true } as Record<string, unknown> | Error,
}));
vi.mock("@/lib/env", () => ({ serverEnv: { WORKER_SECRET: "s".repeat(64) } }));
vi.mock("@/server/renders", () => ({
  checkRenderPoster: async () => {
    if (state.answer instanceof Error) throw state.answer;
    return state.answer;
  },
}));

const { POST } = await import("./route");
const TASK = "00000000-0000-4000-8000-000000000001";
const call = (body: unknown, secret = "s".repeat(64)) =>
  POST(
    new Request("https://app/api/worker/safety-check", {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  state.answer = { result: "checked", allowed: true };
});

describe("POST /api/worker/safety-check", () => {
  it("needs the worker secret and a task + key", async () => {
    expect((await call({ taskId: TASK, key: "k.jpg" }, "wrong")).status).toBe(401);
    expect((await call({ taskId: "x" })).status).toBe(400);
  });

  it("answers allowed true / false", async () => {
    expect(await (await call({ taskId: TASK, key: "k.jpg" })).json()).toEqual({ allowed: true });
    state.answer = { result: "checked", allowed: false };
    expect(await (await call({ taskId: TASK, key: "k.jpg" })).json()).toEqual({ allowed: false });
  });

  it("refuses other tasks' files, and says 503 when it couldn't check", async () => {
    state.answer = { result: "ignored", reason: "not this task's poster" };
    expect((await call({ taskId: TASK, key: "k.jpg" })).status).toBe(409);
    state.answer = new Error("fal down");
    expect((await call({ taskId: TASK, key: "k.jpg" })).status).toBe(503);
  });
});
