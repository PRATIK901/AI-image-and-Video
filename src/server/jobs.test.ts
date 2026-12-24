import { beforeEach, describe, expect, it, vi } from "vitest";

// jobs.ts talks to Supabase, the AI providers, R2 and the credit functions: all replaced by
// small fakes here. finish_job itself is tested in SQL (supabase/tests/jobs.test.sql).

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_APP_URL = "https://app.example.com";
  process.env.WEBHOOK_SECRET = "w".repeat(64);
});
vi.mock("server-only", () => ({}));

type Job = Record<string, unknown> & { id: string; status: string };
const fake = vi.hoisted(() => ({
  models: {} as Record<string, Record<string, unknown>>,
  jobs: {} as Record<string, Job>,
  rpc: [] as [string, Record<string, unknown>][],
  uploads: [] as string[],
  deleted: [] as string[],
  safety: { allowed: true, checked: true } as
    { allowed: true; checked: boolean } | { allowed: false; flagged: string[] } | Error,
  reserve: vi.fn(),
  moderation: { allowed: true } as { allowed: true } | { allowed: false; reason: string },
  providers: {} as Record<
    string,
    {
      submit: ReturnType<typeof vi.fn>;
      getStatus: ReturnType<typeof vi.fn>;
      getResult: ReturnType<typeof vi.fn>;
    }
  >,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const filters: Record<string, unknown> = {};
      let inserted: Record<string, unknown> | null = null;
      let updates: Record<string, unknown> | null = null;
      // a job as the database would return it, with its model's endpoint
      const withModel = (job: Job | undefined) =>
        job && {
          ...job,
          models: job.models ?? {
            endpoint_id: fake.models[job.model_id as string]?.endpoint_id,
          },
        };
      const rows = () =>
        table === "models"
          ? Object.values(fake.models)
          : Object.values(fake.jobs).filter((job) => ["queued", "running"].includes(job.status));
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => ((filters[column] = value), query),
        in: () => query,
        or: () => query,
        order: () => query,
        limit: () => query,
        update: (values: Record<string, unknown>) => ((updates = values), query),
        insert: (values: Record<string, unknown>) => {
          inserted = {
            id: `job-${Object.keys(fake.jobs).length + 1}`,
            status: "queued",
            ...values,
          };
          fake.jobs[inserted.id as string] = inserted as Job;
          return query;
        },
        single: async () => ({
          data: inserted ?? withModel(fake.jobs[filters.id as string]) ?? null,
          error: null,
        }),
        maybeSingle: async () => ({
          data: (table === "models" ? fake.models : fake.jobs)[filters.id as string] ?? null,
          error: null,
        }),
        then: (resolve: (value: unknown) => void) => {
          if (updates) {
            // update … where every eq() matches
            const matched = Object.values(fake.jobs).filter((job) =>
              Object.entries(filters).every(([column, value]) => job[column] === value),
            );
            matched.forEach((job) => Object.assign(job, updates));
            return resolve({ data: matched.map((job) => ({ id: job.id })), error: null });
          }
          return resolve({ data: rows(), error: null });
        },
      };
      return query;
    },
    rpc: (name: string, args: Record<string, unknown>) => {
      fake.rpc.push([name, args]);
      let data: unknown = null;
      if (name === "finish_job") {
        const job = fake.jobs[args.p_job_id as string]!;
        const changed = !["succeeded", "failed"].includes(job.status);
        if (changed) job.status = args.p_succeeded ? "succeeded" : "failed";
        data = { status: job.status, changed, credits: 0 };
      }
      const result = Promise.resolve({ data, error: null });
      return Object.assign(result, { single: () => result });
    },
  }),
}));
vi.mock("@/lib/providers", () => ({ getProvider: (name: string) => fake.providers[name] }));
vi.mock("@/lib/r2", () => ({
  uploadFromUrl: async (_url: string, key: string) => (
    fake.uploads.push(key),
    { key, url: `https://cdn/${key}`, size: 10 }
  ),
  uploadBuffer: async (key: string) => (fake.uploads.push(key), { key, url: `https://cdn/${key}` }),
  deleteObject: async (key: string) => void fake.deleted.push(key),
}));
vi.mock("@/server/output-safety", () => ({
  checkJobOutputs: async () => {
    if (fake.safety instanceof Error) throw fake.safety;
    return fake.safety;
  },
}));
vi.mock("@/server/credits", () => ({
  reserveCredits: (...args: unknown[]) => fake.reserve(...args),
}));
vi.mock("@/server/moderation", () => ({ checkModeration: async () => fake.moderation }));
const lowCredits = vi.hoisted(() => [] as unknown[]);
vi.mock("@/server/notifications", () => ({
  notifyLowCredits: async (input: unknown) => void lowCredits.push(input),
}));

const jobs = await import("@/server/jobs");
const {
  createJob,
  prepareJob,
  submitJob,
  handleFalWebhook,
  jobWebhookToken,
  jobWebhookUrl,
  syncJob,
  syncStuckJobs,
  verifyJobWebhookToken,
} = jobs;

const WS = "11111111-1111-4111-8111-111111111111";
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const rpcNames = () => fake.rpc.map(([name]) => name);
const finishCalls = () =>
  fake.rpc.filter(([name]) => name === "finish_job").map(([, args]) => args);

function runningJob(overrides: Partial<Job> = {}): Job {
  const job: Job = {
    id: "job-9",
    workspace_id: WS,
    provider: "fal",
    provider_request_id: "req-9",
    status: "running",
    created_at: minutesAgo(2),
    started_at: minutesAgo(2),
    models: { endpoint_id: "fal-ai/flashtalk" },
    ...overrides,
  };
  fake.jobs[job.id] = job;
  return job;
}

beforeEach(() => {
  fake.deleted = [];
  fake.safety = { allowed: true, checked: true };
  fake.models = {
    "m-fal": {
      id: "m-fal",
      provider: "fal",
      endpoint_id: "fal-ai/flashtalk",
      credits: 200,
      enabled: true,
      cost_usd_per_unit: 0.02,
      unit_size: 1,
    },
    "m-off": { id: "m-off", provider: "fal", endpoint_id: "x", credits: 200, enabled: false },
    "m-text": { id: "m-text", provider: "openrouter", endpoint_id: "x", credits: 0, enabled: true },
  };
  fake.jobs = {};
  fake.rpc = [];
  fake.uploads = [];
  fake.moderation = { allowed: true };
  fake.reserve = vi.fn(async () => ({ balance: 150 }));
  const provider = () => ({
    submit: vi.fn(async () => ({ requestId: "req-1" })),
    getStatus: vi.fn(async () => ({ state: "running", queuePosition: null, error: null })),
    getResult: vi.fn(),
  });
  fake.providers = { fal: provider(), prodia: provider() };
  vi.unstubAllEnvs();
});

describe("webhook token", () => {
  it("is valid only for the job it was made for", () => {
    const token = jobWebhookToken("job-1");
    expect(verifyJobWebhookToken("job-1", token)).toBe(true);
    expect(verifyJobWebhookToken("job-2", token)).toBe(false);
    expect(verifyJobWebhookToken("job-1", token.slice(0, -1) + "x")).toBe(false);
    expect(verifyJobWebhookToken("job-1", "")).toBe(false);
  });

  it("builds the webhook URL on the app address, or WEBHOOK_BASE_URL (a tunnel)", () => {
    const url = new URL(jobWebhookUrl("fal", "job-1"));
    expect(url.origin + url.pathname).toBe("https://app.example.com/api/webhooks/fal");
    expect(url.searchParams.get("job")).toBe("job-1");
    expect(verifyJobWebhookToken("job-1", url.searchParams.get("token")!)).toBe(true);
    vi.stubEnv("WEBHOOK_BASE_URL", "https://abc.trycloudflare.com/");
    expect(jobWebhookUrl("prodia", "job-1")).toMatch(
      /^https:\/\/abc\.trycloudflare\.com\/api\/webhooks\/prodia\?job=job-1&token=/,
    );
  });
});

describe("prepareJob / submitJob", () => {
  it("saves our cost estimate from the units the job uses", async () => {
    const { jobId } = await prepareJob({
      workspaceId: WS,
      kind: "avatar",
      modelId: "m-fal",
      input: {},
      credits: 120,
      units: 18.5,
    });
    expect(fake.jobs[jobId]!.cost_estimate_usd).toBeCloseTo(0.37);
  });

  const request = {
    workspaceId: WS,
    kind: "avatar" as const,
    modelId: "m-fal",
    input: { image_url: "face.png" },
    credits: 120,
    adProjectId: "project-1",
    step: "body:avatar",
  };

  it("holds the credits but waits; sending adds the audio and happens only once", async () => {
    const { jobId } = await prepareJob(request);
    expect(fake.jobs[jobId]).toMatchObject({
      waiting: true,
      step: "body:avatar",
      ad_project_id: "project-1",
      // no units given: one block of the model's unit ($0.02 per second)
      cost_estimate_usd: 0.02,
    });
    expect(fake.reserve).toHaveBeenCalledWith({ workspaceId: WS, amount: 120, jobId });
    // the balance after the hold goes to the low-credit check
    expect(lowCredits.at(-1)).toEqual({ workspaceId: WS, balance: 150, spent: 120 });
    expect(fake.providers.fal!.submit).not.toHaveBeenCalled();

    expect(await submitJob(jobId, { audio_url: "voice.mp3" })).toBe(true);
    expect(fake.providers.fal!.submit.mock.calls[0]![1]).toEqual({
      image_url: "face.png",
      audio_url: "voice.mp3",
    });
    expect(fake.jobs[jobId]!.waiting).toBe(false);
    expect(await submitJob(jobId)).toBe(false); // already sent
    expect(fake.providers.fal!.submit).toHaveBeenCalledTimes(1);
  });

  it("refunds the held credits when the reservation fails half-way", async () => {
    fake.reserve = vi.fn(async () => {
      throw new Error("INSUFFICIENT_CREDITS");
    });
    await expect(prepareJob(request)).rejects.toThrow("INSUFFICIENT_CREDITS");
    expect(finishCalls()[0]).toMatchObject({ p_succeeded: false });
  });
});

describe("createJob", () => {
  const request = {
    workspaceId: WS,
    kind: "avatar" as const,
    modelId: "m-fal",
    input: { prompt: "hi" },
  };

  it("reserves the model's credits, submits with the signed webhook URL and starts the job", async () => {
    const { jobId } = await createJob(request);
    expect(fake.reserve).toHaveBeenCalledWith({ workspaceId: WS, amount: 200, jobId });
    const [endpoint, input, webhook] = fake.providers.fal!.submit.mock.calls[0]!;
    expect([endpoint, input]).toEqual(["fal-ai/flashtalk", { prompt: "hi" }]);
    expect(webhook).toBe(jobWebhookUrl("fal", jobId));
    expect(fake.rpc).toEqual([["start_job", { p_job_id: jobId, p_provider_request_id: "req-1" }]]);
    expect(fake.jobs[jobId]).toMatchObject({
      workspace_id: WS,
      kind: "avatar",
      provider: "fal",
      model_id: "m-fal",
    });
  });

  it("holds no credits when told 0 (a part of an ad already paid for)", async () => {
    await createJob({ ...request, credits: 0 });
    expect(fake.reserve).not.toHaveBeenCalled();
  });

  it("stops before anything when moderation blocks it", async () => {
    fake.moderation = { allowed: false, reason: "Not allowed" };
    await expect(createJob(request)).rejects.toMatchObject({ code: "BLOCKED" });
    expect(Object.keys(fake.jobs)).toEqual([]);
  });

  it("refuses unknown, switched-off and text models", async () => {
    await expect(createJob({ ...request, modelId: "nope" })).rejects.toMatchObject({
      code: "MODEL_NOT_FOUND",
    });
    await expect(createJob({ ...request, modelId: "m-off" })).rejects.toMatchObject({
      code: "MODEL_NOT_USABLE",
    });
    await expect(createJob({ ...request, modelId: "m-text" })).rejects.toMatchObject({
      code: "MODEL_NOT_USABLE",
    });
  });

  it("marks the job failed and doesn't submit when credits can't be reserved", async () => {
    fake.reserve.mockRejectedValue(new Error("This needs 200 credits, but the balance is 50."));
    await expect(createJob(request)).rejects.toThrow(/balance is 50/);
    expect(fake.providers.fal!.submit).not.toHaveBeenCalled();
    expect(finishCalls()).toEqual([
      expect.objectContaining({ p_succeeded: false, p_error: expect.stringMatching(/balance/) }),
    ]);
  });

  it("refunds at once when the provider refuses the job", async () => {
    fake.providers.fal!.submit.mockRejectedValue(new Error("HTTP 422"));
    await expect(createJob(request)).rejects.toMatchObject({ code: "SUBMIT_FAILED" });
    expect(finishCalls()).toEqual([
      expect.objectContaining({ p_succeeded: false, p_error: expect.stringMatching(/HTTP 422/) }),
    ]);
    expect(rpcNames()).not.toContain("start_job");
  });
});

describe("handleFalWebhook", () => {
  const ok = {
    requestId: "req-9",
    ok: true,
    error: null,
    output: { seed: 1 },
    files: [{ kind: "url" as const, url: "https://fal.media/a.mp4", contentType: "video/mp4" }],
  };

  it("copies the files to R2 and finishes the job as succeeded", async () => {
    runningJob();
    expect(await handleFalWebhook("job-9", ok)).toMatchObject({
      result: "finished",
      status: "succeeded",
    });
    expect(fake.uploads).toEqual([`workspaces/${WS}/jobs/job-9/output-1.mp4`]);
    expect(finishCalls()[0]).toMatchObject({
      p_succeeded: true,
      p_output: {
        files: [{ key: `workspaces/${WS}/jobs/job-9/output-1.mp4`, contentType: "video/mp4" }],
        result: { seed: 1 },
      },
    });
  });

  it("fails a result the safety check stopped: files deleted, credits refunded", async () => {
    runningJob({ kind: "image", ad_project_id: null });
    fake.safety = { allowed: false, flagged: ["https://cdn/x"] };
    expect(await handleFalWebhook("job-9", ok)).toMatchObject({ status: "failed" });
    expect(fake.deleted).toEqual([`workspaces/${WS}/jobs/job-9/output-1.mp4`]);
    expect(finishCalls()[0]).toMatchObject({
      p_succeeded: false,
      p_error: expect.stringMatching(/safety check stopped this result/),
    });
  });

  it("tries again later when the safety check can't run, and gives up after 2 hours", async () => {
    runningJob();
    fake.safety = new Error("fal busy");
    await expect(handleFalWebhook("job-9", ok)).rejects.toThrow("fal busy");
    expect(finishCalls()).toEqual([]);

    runningJob({ created_at: minutesAgo(200), started_at: minutesAgo(200) });
    expect(await handleFalWebhook("job-9", ok)).toMatchObject({ status: "failed" });
    expect(finishCalls()[0]).toMatchObject({
      p_succeeded: false,
      p_error: expect.stringMatching(/Couldn't run the safety check/),
    });
  });

  it("does nothing the second time (no copies, no second finish)", async () => {
    runningJob();
    await handleFalWebhook("job-9", ok);
    expect(await handleFalWebhook("job-9", ok)).toMatchObject({ result: "already-finished" });
    expect(fake.uploads).toHaveLength(1);
    expect(finishCalls()).toHaveLength(1);
  });

  it("finishes (and refunds) a failed job once, also when fal sends the failure twice", async () => {
    runningJob();
    fake.providers.fal!.getStatus.mockResolvedValue({
      state: "failed",
      queuePosition: null,
      error: "Face not found",
    });
    const failed = { ...ok, ok: false, error: "Invalid status code: 422", files: [] };
    await handleFalWebhook("job-9", failed);
    expect(await handleFalWebhook("job-9", failed)).toMatchObject({ result: "already-finished" });
    expect(finishCalls()).toEqual([
      expect.objectContaining({ p_succeeded: false, p_error: "Face not found" }),
    ]);
  });

  it("ignores unknown jobs and calls about another request", async () => {
    expect(await handleFalWebhook("nope", ok)).toMatchObject({ result: "ignored" });
    runningJob({ provider_request_id: "req-other" });
    expect(await handleFalWebhook("job-9", ok)).toMatchObject({
      result: "ignored",
      reason: "different request",
    });
    expect(finishCalls()).toEqual([]);
  });

  it("asks fal for the final state when the webhook reports a failure", async () => {
    runningJob();
    fake.providers.fal!.getStatus.mockResolvedValue({
      state: "failed",
      queuePosition: null,
      error: "Face not found",
    });
    await handleFalWebhook("job-9", {
      ...ok,
      ok: false,
      error: "Invalid status code: 422",
      files: [],
    });
    expect(finishCalls()).toEqual([
      expect.objectContaining({ p_succeeded: false, p_error: "Face not found" }),
    ]);
  });
});

describe("syncJob", () => {
  it("finishes a Prodia job from its result (bytes) with the reported cost", async () => {
    runningJob({ provider: "prodia", models: { endpoint_id: "inference.x" } });
    fake.providers.prodia!.getStatus.mockResolvedValue({
      state: "succeeded",
      queuePosition: null,
      error: null,
    });
    fake.providers.prodia!.getResult.mockResolvedValue({
      output: { id: "p1" },
      files: [
        { kind: "bytes", name: "video.mp4", bytes: new Uint8Array(4), contentType: "video/mp4" },
      ],
      costUsd: 0.084,
    });
    expect(await syncJob("job-9")).toMatchObject({ result: "finished", status: "succeeded" });
    expect(fake.uploads).toEqual([`workspaces/${WS}/jobs/job-9/output-1.mp4`]);
    expect(finishCalls()[0]).toMatchObject({ p_succeeded: true, p_cost_usd: 0.084 });
  });

  it("leaves a running job alone", async () => {
    runningJob();
    expect(await syncJob("job-9")).toEqual({ job: "job-9", result: "still-running" });
    expect(finishCalls()).toEqual([]);
  });

  it("fails (and so refunds) a job that never reached the provider after 15 minutes", async () => {
    runningJob({
      status: "queued",
      provider_request_id: null,
      created_at: minutesAgo(20),
      started_at: null,
    });
    expect(await syncJob("job-9")).toMatchObject({ result: "finished", status: "failed" });
    expect(finishCalls()[0]).toMatchObject({ p_error: "The job never started." });
  });

  it("gives up on a job still running after 2 hours", async () => {
    runningJob({ started_at: minutesAgo(130) });
    expect(await syncJob("job-9")).toMatchObject({ result: "finished", status: "failed" });
  });
});

describe("syncStuckJobs", () => {
  it("checks every job and keeps going when one fails", async () => {
    runningJob({ id: "job-a" });
    runningJob({ id: "job-b" });
    fake.providers
      .fal!.getStatus.mockRejectedValueOnce(new Error("fal is down"))
      .mockResolvedValueOnce({ state: "failed", queuePosition: null, error: "Bad input" });
    const summary = await syncStuckJobs();
    expect(summary).toMatchObject({ checked: 2, finished: 1, errors: 1, stillRunning: 0 });
  });
});
