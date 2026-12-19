import { beforeEach, describe, expect, it, vi } from "vitest";

// POST /api/worker/callback, with handleRenderCallback replaced by a stand-in.

const state = vi.hoisted(() => ({ handled: [] as string[], fail: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ serverEnv: { WORKER_SECRET: "s".repeat(64) } }));
vi.mock("@/server/renders", () => ({
  handleRenderCallback: async (taskId: string) => {
    if (state.fail) throw new Error("db down");
    state.handled.push(taskId);
    return { result: "saved", status: "succeeded" };
  },
}));

const { POST } = await import("./route");
const TASK = "00000000-0000-4000-8000-000000000301";
const call = (auth: string | null, body: unknown) =>
  POST(
    new Request("https://app.example.com/api/worker/callback", {
      method: "POST",
      headers: auth ? { authorization: auth } : {},
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  state.handled = [];
  state.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/worker/callback", () => {
  it("accepts the worker's secret and saves the task", async () => {
    const response = await call(`Bearer ${"s".repeat(64)}`, { taskId: TASK });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: "saved", status: "succeeded" });
    expect(state.handled).toEqual([TASK]);
  });

  it("refuses a missing or wrong secret before reading anything", async () => {
    expect((await call(null, { taskId: TASK })).status).toBe(401);
    expect((await call("Bearer nope", { taskId: TASK })).status).toBe(401);
    expect(state.handled).toEqual([]);
  });

  it("refuses a bad body, and asks for a retry when saving fails", async () => {
    expect((await call(`Bearer ${"s".repeat(64)}`, { taskId: "x" })).status).toBe(400);
    state.fail = true;
    expect((await call(`Bearer ${"s".repeat(64)}`, { taskId: TASK })).status).toBe(500);
  });
});
