import { beforeEach, describe, expect, it, vi } from "vitest";

// advanceAd() / retryVariant() against a small in-memory database. The job system, models,
// R2 and the text model are fakes; the step plan itself is tested in src/lib/ad-plan.test.ts.

vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  submitted: [] as [string, Row][],
  prepared: [] as Row[],
  /** The switched-on speech-to-text model (caption word timings), or none. */
  transcriber: null as Row | null,
  failInsert: false,
  /** prepareJob() throws this (e.g. not enough credits) for steps matching `failStep`. */
  failPrepare: null as { step: RegExp; error: Error } | null,
  failed: [] as string[],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const filters: [string, (value: unknown) => boolean][] = [];
      let action:
        | { kind: "update"; values: Row }
        | { kind: "upsert"; rows: Row[] }
        | { kind: "delete" }
        | null = null;
      const rows = () =>
        (fake.tables[table] ??= []).filter((row) =>
          filters.every(([column, ok]) => ok(row[column])),
        );
      const run = () => {
        if (action?.kind === "update") {
          const matched = rows();
          matched.forEach((row) => Object.assign(row, (action as { values: Row }).values));
          return matched;
        }
        if (action?.kind === "delete") {
          const matched = rows();
          fake.tables[table] = fake.tables[table]!.filter((row) => !matched.includes(row));
          return matched;
        }
        if (action?.kind === "upsert") {
          for (const row of action.rows) {
            const exists = fake.tables[table]!.some(
              (old) => old.ad_variant_id === row.ad_variant_id && old.format === row.format,
            );
            if (!exists)
              fake.tables[table]!.push({
                id: `r${fake.tables[table]!.length}`,
                status: "queued",
                ...row,
              });
          }
          return [];
        }
        return rows();
      };
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => (filters.push([column, (v) => v === value]), query),
        in: (column: string, values: unknown[]) => (
          filters.push([column, (v) => values.includes(v)]),
          query
        ),
        order: () => query,
        limit: () => query,
        update: (values: Row) => ((action = { kind: "update", values }), query),
        delete: () => ((action = { kind: "delete" }), query),
        insert: (list: Row[]) => {
          if (fake.failInsert) return Promise.resolve({ error: { message: "insert failed" } });
          (fake.tables[table] ??= []).push(...list.map((row) => ({ ...row })));
          return Promise.resolve({ error: null });
        },
        upsert: (list: Row[]) => {
          action = { kind: "upsert", rows: list };
          return query;
        },
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => void) => resolve({ data: run(), error: null }),
      };
      return query;
    },
  }),
}));

vi.mock("@/server/jobs", () => {
  class JobError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  const job = (id: string) => fake.tables.jobs!.find((row) => row.id === id)!;
  return {
    JobError,
    failJob: async (id: string, error: string) => {
      fake.failed.push(id);
      return Object.assign(job(id), { status: "failed", waiting: false, error });
    },
    submitJob: async (id: string, patch: Row) => {
      fake.submitted.push([id, patch]);
      Object.assign(job(id), { waiting: false, status: "running" });
      return true;
    },
    prepareJob: async (request: Row) => {
      if (fake.failPrepare?.step.test(String(request.step))) throw fake.failPrepare.error;
      const id = `job-new-${fake.prepared.length}`;
      fake.prepared.push(request);
      fake.tables.jobs!.push({
        id,
        ad_project_id: request.adProjectId,
        step: request.step,
        status: "queued",
        waiting: true,
        output: null,
        input: request.input,
        created_at: `2026-12-18T11:00:0${fake.prepared.length}Z`,
      });
      return { jobId: id };
    },
  };
});
vi.mock("@/server/models", () => ({
  getEnabledModels: async () => (fake.transcriber ? [fake.transcriber] : []),
  getTierPreset: async () => ({
    tier: "standard",
    avatar: { id: "m-avatar", credits: 200, credits_per_hook: 50 },
    voice: { id: "m-voice" },
    broll: { id: "m-broll" },
    brollClips: 2,
    brollClipSeconds: 5,
  }),
}));
vi.mock("@/server/tts", () => ({ speechInput: (text: string) => ({ prompt: text }) }));
vi.mock("@/server/broll-prompts", () => ({
  writeBrollPrompts: async () => ["new prompt 1", "new prompt 2"],
}));
vi.mock("@/lib/r2", () => ({ getPublicUrl: (key: string) => `https://cdn/${key}` }));

const { addHookVariations, advanceAd, retryVariant, NEEDS_RETRY } = await import("./orchestrator");
type RenderInput = import("@/lib/generation-inputs").RenderTaskInput;

const P = "project-1";
const PRODUCT = "00000000-0000-4000-8000-0000000000a1";
const PRESENTER = "00000000-0000-4000-8000-0000000000a2";
const VOICE = "00000000-0000-4000-8000-0000000000a3";
const MAIN = "variant-main";
const WS = "ws-1";

const draft = {
  version: 1,
  step: 7,
  productId: PRODUCT,
  language: "en",
  presenterId: PRESENTER,
  voiceId: VOICE,
  tier: "standard",
  broll: false,
  formats: ["9:16", "1:1"],
  script: {
    language: "en",
    hooks: [{ style: "problem-solution", text: "Dry skin?" }],
    selected: [0],
    body: "Try this serum.",
    cta: "Shop now.",
  },
};

const file = (name: string) => ({
  files: [{ key: `k/${name}`, url: `https://cdn/k/${name}` }],
  result: { duration: 4 },
});
const job = (step: string, status: string, extra: Row = {}): Row => ({
  id: step,
  step,
  status,
  waiting: false,
  input: {},
  output: status === "succeeded" ? file(step) : null,
  created_at: "2026-12-18T10:00:00Z",
  ...extra,
});

beforeEach(() => {
  fake.submitted = [];
  fake.prepared = [];
  fake.transcriber = null;
  fake.failInsert = false;
  fake.failPrepare = null;
  fake.failed = [];
  fake.tables = {
    ad_projects: [
      { id: P, workspace_id: WS, settings: draft, product_id: PRODUCT, brand_kit_id: null },
    ],
    ad_variants: [
      {
        id: MAIN,
        project_id: P,
        workspace_id: WS,
        kind: "original",
        hook_text: "Dry skin?",
        language: "english",
        formats: ["9:16", "1:1"],
        watermarked: false,
        status: "generating",
      },
    ],
    render_tasks: [],
    presenters: [{ id: PRESENTER, source_image_key: "presenters/a.png" }],
    voices: [{ id: VOICE, provider_voice_id: "v1", language_boost: "English", model_id: null }],
    products: [{ id: PRODUCT, name: "Serum", brand: null, description: null, benefits: [] }],
    product_images: [],
    models: [
      {
        id: "m-voice",
        endpoint_id: "fal-ai/minimax/speech-2.8-turbo",
        cost_usd_per_unit: 0.06,
        unit_size: 1000,
      },
      { id: "m-avatar", endpoint_id: "fal-ai/flashtalk", cost_usd_per_unit: 0.02, unit_size: 1 },
      {
        id: "m-broll",
        endpoint_id: "fal-ai/kling-video/v3/standard/image-to-video",
        cost_usd_per_unit: 0.084,
        unit_size: 1,
      },
      {
        id: "m-stt",
        endpoint_id: "fal-ai/elevenlabs/speech-to-text/scribe-v2",
        cost_usd_per_unit: 0.008,
        unit_size: 60,
      },
    ],
    jobs: [],
  };
});

const setJobs = (...jobs: Row[]) =>
  (fake.tables.jobs = jobs.map((row) => ({ ad_project_id: P, ...row })));
const variant = () => fake.tables.ad_variants![0]!;

describe("advanceAd", () => {
  it("sends a presenter clip once its voice-over is ready, with the audio's address", async () => {
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "queued", { waiting: true }),
      job(`hook:${MAIN}:voice`, "running"),
      job(`hook:${MAIN}:avatar`, "queued", { waiting: true }),
    );
    await advanceAd(P);
    expect(fake.submitted).toEqual([["body:avatar", { audio_url: "https://cdn/k/body:voice" }]]);
    expect(variant().status).toBe("generating");
    expect(fake.tables.render_tasks).toEqual([]);
  });

  it("cancels a clip whose voice-over failed and marks the ad as needing a retry", async () => {
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "running"),
      job(`hook:${MAIN}:voice`, "failed"),
      job(`hook:${MAIN}:avatar`, "queued", { waiting: true }),
    );
    await advanceAd(P);
    expect(fake.tables.jobs!.find((row) => row.step === `hook:${MAIN}:avatar`)).toMatchObject({
      status: "failed",
    });
    expect(variant()).toMatchObject({ status: "failed", error: NEEDS_RETRY });
    expect(fake.submitted).toEqual([]);
  });

  it("creates one render task per format with every file, once", async () => {
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job(`hook:${MAIN}:voice`, "succeeded"),
      job(`hook:${MAIN}:avatar`, "succeeded"),
    );
    await advanceAd(P);
    expect(fake.tables.render_tasks!.map((task) => task.format)).toEqual(["9:16", "1:1"]);
    const input = fake.tables.render_tasks![0]!.input as Row;
    expect(input).toMatchObject({
      version: 2,
      format: "9:16",
      watermark: false,
      watermarkText: null,
      aiLabel: true,
      segments: {
        hook: {
          presenter: { key: `k/hook:${MAIN}:avatar`, seconds: 4 },
          text: "Dry skin?",
          words: null,
        },
        body: { voice: { key: "k/body:voice" }, cta: "Shop now.", words: null },
      },
      broll: [],
      captions: { style: "bold-pop" },
    });
    await advanceAd(P); // a second call changes nothing
    expect(fake.tables.render_tasks).toHaveLength(2);
  });

  it("sends the speech-to-text with the voice-over's audio and waits for it", async () => {
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job("body:words", "queued", { waiting: true }),
      job(`hook:${MAIN}:voice`, "succeeded"),
      job(`hook:${MAIN}:avatar`, "succeeded"),
      job(`hook:${MAIN}:words`, "running"),
    );
    await advanceAd(P);
    expect(fake.submitted).toEqual([["body:words", { audio_url: "https://cdn/k/body:voice" }]]);
    expect(fake.tables.render_tasks).toEqual([]); // the timings aren't back yet
  });

  it("goes ahead without timings when the speech-to-text failed, and passes them when not", async () => {
    const heard = { words: [{ text: "Dry", start: 0.1, end: 0.4, type: "word" }] };
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job("body:words", "failed"),
      job(`hook:${MAIN}:voice`, "succeeded"),
      job(`hook:${MAIN}:avatar`, "succeeded"),
      job(`hook:${MAIN}:words`, "succeeded", { output: { files: [], result: heard } }),
    );
    await advanceAd(P);
    expect(variant().status).not.toBe("failed");
    const input = fake.tables.render_tasks![0]!.input as RenderInput;
    expect(input.segments.hook.words).toEqual([{ text: "Dry", start: 0.1, end: 0.4 }]);
    expect(input.segments.body.words).toBeNull();
  });
});

describe("retryVariant", () => {
  it("makes only the failed parts again and sends what can go", async () => {
    variant().status = "failed";
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job(`hook:${MAIN}:voice`, "failed"),
      job(`hook:${MAIN}:avatar`, "failed"),
    );
    expect(await retryVariant(WS, MAIN)).toEqual({ retried: 2 });
    expect(fake.prepared.map((request) => [request.step, request.credits])).toEqual([
      [`hook:${MAIN}:voice`, expect.any(Number)],
      [`hook:${MAIN}:avatar`, expect.any(Number)],
    ]);
    // the new voice-over is sent now; its presenter clip waits for it
    expect(fake.submitted.map(([id]) => id)).toEqual(["job-new-0"]);
    expect(variant().status).toBe("generating");
  });

  it("plans the speech-to-text of a new voice-over when a transcription model is on", async () => {
    fake.transcriber = { id: "m-stt", endpoint_id: "fal-ai/elevenlabs/speech-to-text/scribe-v2" };
    variant().status = "failed";
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job(`hook:${MAIN}:voice`, "failed"),
      job(`hook:${MAIN}:avatar`, "failed"),
    );
    await retryVariant(WS, MAIN);
    const words = fake.prepared.find((request) => request.step === `hook:${MAIN}:words`);
    expect(words).toMatchObject({
      kind: "transcript",
      modelId: "m-stt",
      input: { language_code: "eng", diarize: false, tag_audio_events: false },
    });
  });

  it("puts a failed assembly back in the worker's queue", async () => {
    variant().status = "failed";
    fake.tables.render_tasks = [
      { id: "r1", ad_variant_id: MAIN, format: "9:16", status: "failed", error: "ffmpeg" },
    ];
    expect(await retryVariant(WS, MAIN)).toEqual({ retried: 1 });
    expect(fake.tables.render_tasks[0]).toMatchObject({
      status: "queued",
      error: null,
      attempts: 0,
    });
  });

  it("refuses ads that don't need it or aren't in the workspace", async () => {
    await expect(retryVariant(WS, MAIN)).rejects.toMatchObject({ code: "NOTHING_TO_RETRY" });
    await expect(retryVariant("other-ws", MAIN)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("addHookVariations", () => {
  const order = (hooks: string[], maxAds = 10) => ({
    workspaceId: WS,
    userId: "user-1",
    projectId: P,
    hooks,
    maxAds,
  });
  const finished = () => {
    variant().status = "ready";
    setJobs(
      job("body:voice", "succeeded"),
      job("body:avatar", "succeeded"),
      job(`hook:${MAIN}:voice`, "succeeded"),
      job(`hook:${MAIN}:avatar`, "succeeded"),
    );
    fake.tables.render_tasks = [
      { id: "r1", ad_variant_id: MAIN, ad_project_id: P, format: "9:16", status: "succeeded" },
    ];
  };

  it("makes only each new hook's voice + presenter clip, at the extra-hook price", async () => {
    finished();
    const { variantIds } = await addHookVariations(order(["Tired of sticky serums?"]));
    const [id] = variantIds;
    expect(fake.tables.ad_variants!.find((row) => row.id === id)).toMatchObject({
      kind: "hook",
      parent_variant_id: MAIN,
      hook_text: "Tired of sticky serums?",
      formats: ["9:16", "1:1"],
      watermarked: false,
      tier: "standard",
    });
    // the body and B-roll are reused: nothing shared is made again
    expect(fake.prepared.map((request) => request.step)).toEqual([
      `hook:${id}:voice`,
      `hook:${id}:avatar`,
    ]);
    const credits = fake.prepared.reduce((sum, request) => sum + Number(request.credits), 0);
    expect(credits).toBe(50);
    expect(fake.prepared.every((request) => request.adVariantId === id)).toBe(true);
    // its voice-over goes now; the presenter clip waits for it
    expect(fake.submitted.map(([jobId]) => jobId)).toEqual(["job-new-0"]);
  });

  it("waits for the main ad, and keeps to the limit", async () => {
    await expect(addHookVariations(order(["New hook"]))).rejects.toMatchObject({
      code: "NOT_READY",
    });
    finished();
    await expect(addHookVariations(order(["A", "B"], 2))).rejects.toMatchObject({
      code: "LIMIT",
    });
    await expect(
      addHookVariations({ ...order(["A"]), workspaceId: "other-ws" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(fake.tables.ad_variants).toHaveLength(1);
  });

  it("leaves nothing behind when the credits run out half-way", async () => {
    finished();
    const noCredits = Object.assign(new Error("Not enough credits"), {
      code: "INSUFFICIENT_CREDITS",
    });
    fake.failPrepare = { step: /:avatar$/, error: noCredits };
    await expect(addHookVariations(order(["A new hook"]))).rejects.toBe(noCredits);
    expect(fake.tables.ad_variants!.map((row) => row.id)).toEqual([MAIN]);
    // the voice-over's held credits were given back
    expect(fake.failed).toEqual(["job-new-0"]);
    expect(fake.submitted).toEqual([]);
  });
});
