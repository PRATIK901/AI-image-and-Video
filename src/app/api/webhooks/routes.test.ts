import { beforeEach, describe, expect, it, vi } from "vitest";

// The three job routes, with the job logic replaced by stand-ins (tested in jobs.test.ts).
const state = vi.hoisted(() => ({
  tokenOk: true,
  parse: (async () => ({
    requestId: "r",
    ok: true,
    files: [],
    output: {},
    error: null,
  })) as () => Promise<unknown>,
  handled: [] as string[],
  advanced: [] as string[],
  later: [] as (() => Promise<unknown>)[],
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/billing/records", () => ({
  runBillingMaintenance: async () => ({
    plansChanged: 1,
    workspacesExpired: 2,
    creditsExpired: 300,
  }),
}));
// after() runs its callback once the answer is sent: here we run it by hand
vi.mock("next/server", () => ({
  after: (callback: () => Promise<unknown>) => state.later.push(callback),
}));
vi.mock("@/server/orchestrator", () => ({
  advanceAfterJob: async (jobId: string) => state.advanced.push(jobId),
  advanceActiveAds: async () => ({ advanced: 2 }),
}));
vi.mock("@/server/jobs", () => ({
  verifyJobWebhookToken: () => state.tokenOk,
  handleFalWebhook: async (jobId: string) => (
    state.handled.push(jobId),
    { job: jobId, result: "finished" }
  ),
  syncJob: async (jobId: string) => (
    state.handled.push(jobId),
    { job: jobId, result: "still-running" }
  ),
  syncStuckJobs: async () => ({ checked: 0, finished: 0, stillRunning: 0, errors: 0, jobs: [] }),
}));
vi.mock("@/lib/providers/fal", () => ({ parseFalWebhook: () => state.parse() }));
vi.mock("@/lib/providers", async () => ({
  ProviderError: (await import("@/lib/providers/types")).ProviderError,
}));

const { ProviderError } = await import("@/lib/providers/types");
const fal = await import("./fal/route");
const prodia = await import("./prodia/route");
const cron = await import("../cron/sync-jobs/route");
const billingCron = await import("../cron/billing/route");
const billingWebhook = await import("./billing/route");

const post = (route: { POST: (r: Request) => Promise<Response> }, query = "?job=job-1&token=t") =>
  route.POST(
    new Request(`https://app.example.com/api/webhooks/x${query}`, { method: "POST", body: "{}" }),
  );

beforeEach(() => {
  state.tokenOk = true;
  state.handled = [];
  state.advanced = [];
  state.later = [];
  state.parse = async () => ({ requestId: "r", ok: true, files: [], output: {}, error: null });
  vi.stubEnv("CRON_SECRET", "c".repeat(64));
});

describe("POST /api/webhooks/fal", () => {
  it("handles a call with a valid token and fal signature", async () => {
    const response = await post(fal);
    expect(response.status).toBe(200);
    expect(state.handled).toEqual(["job-1"]);
    // then the job's ad moves forward, after the answer
    expect(state.advanced).toEqual([]);
    await Promise.all(state.later.map((callback) => callback()));
    expect(state.advanced).toEqual(["job-1"]);
  });

  it("refuses a missing or wrong token before reading anything", async () => {
    expect((await post(fal, "?job=job-1")).status).toBe(401);
    state.tokenOk = false;
    expect((await post(fal)).status).toBe(401);
    expect(state.handled).toEqual([]);
  });

  it("refuses a bad fal signature (401) and asks fal to retry when keys can't be fetched (503)", async () => {
    state.parse = async () => {
      throw new ProviderError("fal", "webhook signature is not valid", 401);
    };
    expect((await post(fal)).status).toBe(401);
    state.parse = async () => {
      throw new ProviderError("fal", "could not reach the API");
    };
    expect((await post(fal)).status).toBe(503);
    expect(state.handled).toEqual([]);
  });
});

describe("POST /api/webhooks/prodia", () => {
  it("checks the job with Prodia when the token is valid", async () => {
    expect((await post(prodia)).status).toBe(200);
    expect(state.handled).toEqual(["job-1"]);
    state.tokenOk = false;
    expect((await post(prodia)).status).toBe(401);
  });
});

describe("GET /api/cron/sync-jobs", () => {
  const get = (auth?: string) =>
    cron.GET(
      new Request("https://app.example.com/api/cron/sync-jobs", {
        headers: auth ? { authorization: auth } : {},
      }),
    );

  it("runs only with the CRON_SECRET bearer token", async () => {
    expect((await get()).status).toBe(401);
    expect((await get("Bearer wrong")).status).toBe(401);
    const response = await get(`Bearer ${"c".repeat(64)}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ checked: 0, ads: { advanced: 2 } });
  });
});

describe("GET /api/cron/billing", () => {
  const get = (auth?: string) =>
    billingCron.GET(
      new Request("https://app.example.com/api/cron/billing", {
        headers: auth ? { authorization: auth } : {},
      }),
    );

  it("runs the daily billing job only with the CRON_SECRET bearer token", async () => {
    expect((await get()).status).toBe(401);
    expect((await get("Bearer wrong")).status).toBe(401);
    const response = await get(`Bearer ${"c".repeat(64)}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      plansChanged: 1,
      workspacesExpired: 2,
      creditsExpired: 300,
    });
  });
});

describe("POST /api/webhooks/billing", () => {
  it("answers 404 while payments are manual (no provider webhooks)", async () => {
    const response = await billingWebhook.POST(
      new Request("https://app.example.com/api/webhooks/billing", { method: "POST", body: "{}" }),
    );
    expect(response.status).toBe(404);
  });
});
