import { beforeEach, describe, expect, it, vi } from "vitest";

// The image studio's server side: the database, jobs, credits, moderation, models and R2 are
// fakes. Checks what is sent to the models, what is held in credits and which rows are saved.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  product: null as Row | null,
  item: null as Row | null,
  balance: 500,
  flagged: [] as string[],
  jobs: [] as Row[],
  inserted: [] as Row[],
  audit: [] as Row[],
  submitted: [] as string[],
  deletedRows: [] as string[],
  deletedFiles: [] as string[],
  /** prepareJob() fails from this call on (credits ran out half-way). */
  failFrom: Infinity,
  objectInfo: { size: 1000, contentType: "image/png" } as Row | null,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      let rows: Row[] = [];
      let deleting = false;
      const query = {
        select: () => query,
        eq: (column: string, value: string) => {
          if (deleting && column === "id") fake.deletedRows.push(value);
          return query;
        },
        order: () => query,
        insert: (values: Row | Row[]) => {
          rows = [values].flat();
          // blocks are logged to audit_log (src/server/moderation.ts)
          (table === "audit_log" ? fake.audit : fake.inserted).push(...rows);
          return query;
        },
        delete: () => {
          deleting = true;
          return query;
        },
        maybeSingle: async () => ({ data: table === "products" ? fake.product : fake.item }),
        single: async () => ({ data: { id: "new-1" }, error: null }),
        then: (resolve: (value: unknown) => void) =>
          resolve({ data: rows.map((_, index) => ({ id: `new-${index + 1}` })), error: null }),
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
  return {
    JobError,
    prepareJob: async (job: Row) => {
      if (fake.jobs.length >= fake.failFrom) {
        const { CreditError } = await import("@/server/credits");
        throw new CreditError("INSUFFICIENT_CREDITS", "INSUFFICIENT_CREDITS");
      }
      fake.jobs.push(job);
      return { jobId: `job-${fake.jobs.length}` };
    },
    submitJob: async (jobId: string) => fake.submitted.push(jobId),
    failJob: async () => {},
  };
});
vi.mock("@/server/credits", () => {
  class CreditError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return { CreditError, getBalance: async () => fake.balance };
});
vi.mock("@/server/llm", () => ({
  moderateText: async (text: string) => {
    const hit = fake.flagged.find((word) => text.includes(word));
    return hit
      ? { allowed: false, reasons: [{ category: "medical", detail: `"${hit}" is a claim.` }] }
      : { allowed: true, reasons: [] };
  },
}));
vi.mock("@/server/models", () => ({
  getEnabledModels: async (type: string) =>
    ({
      image: [
        { id: "m-seedream", endpoint_id: "fal-ai/bytedance/seedream/v4.5/edit", credits: 40 },
      ],
      background_removal: [
        { id: "m-bria", endpoint_id: "fal-ai/bria/background/remove", credits: 5 },
      ],
      upscale: [{ id: "m-seedvr", endpoint_id: "fal-ai/seedvr/upscale/image", credits: 5 }],
      animation: [
        {
          id: "m-kling",
          endpoint_id: "fal-ai/kling-video/v3/standard/image-to-video",
          credits: 75,
        },
      ],
    })[type] ?? [],
}));
vi.mock("@/lib/r2", () => ({
  getPublicUrl: (key: string) => `https://media.test/${key}`,
  getObjectInfo: async () => fake.objectInfo,
  deleteObject: async (key: string) => fake.deletedFiles.push(key),
  getObject: async () => ({ stream: new Response(new Uint8Array([1])).body, size: 1 }),
  uploadBuffer: async () => ({}),
}));

const { animateImage, deleteStudioImage, orderImageSet, runImageTool, saveCreative } =
  await import("./images");

const WS = "11111111-1111-4111-8111-111111111111";
const ready = (over: Row = {}) => ({
  id: "img-1",
  workspace_id: WS,
  product_id: "p1",
  kind: "scene",
  preset: "studio-white",
  aspect: "4:5",
  status: "ready",
  storage_key: "workspaces/w/jobs/j/output-1.jpg",
  content_type: "image/jpeg",
  width: 1728,
  height: 2160,
  duration_seconds: null,
  ...over,
});

beforeEach(() => {
  fake.product = {
    id: "p1",
    name: "Glow Serum",
    brand: "Aura",
    product_images: [1, 2, 3, 4].map((n) => ({ storage_key: `photo-${n}.jpg`, sort_order: n })),
  };
  fake.item = ready();
  fake.balance = 500;
  fake.flagged = [];
  fake.jobs = [];
  fake.inserted = [];
  fake.audit = [];
  fake.submitted = [];
  fake.deletedRows = [];
  fake.deletedFiles = [];
  fake.failFrom = Infinity;
  fake.objectInfo = { size: 1000, contentType: "image/png" };
});

const order = (over: Row = {}) => ({
  workspaceId: WS,
  userId: "u1",
  productId: "p1",
  presets: ["studio-white", "festive-diwali", "in-hand"],
  shape: "9:16" as const,
  ...over,
});

describe("orderImageSet", () => {
  it("makes one job per scene, 4 images in all, the set's price split between them", async () => {
    const result = await orderImageSet(order() as Parameters<typeof orderImageSet>[0]);
    expect(result.started).toBe(4);
    expect(fake.jobs.map((job) => job.credits)).toEqual([20, 10, 10]);
    const inputs = fake.jobs.map((job) => job.input as Row);
    expect(inputs.map((input) => input.num_images)).toEqual([2, 1, 1]);
    expect(inputs[0]!.image_urls).toEqual([
      "https://media.test/photo-1.jpg",
      "https://media.test/photo-2.jpg",
      "https://media.test/photo-3.jpg",
    ]);
    expect(inputs[0]!.image_size).toEqual({ width: 1440, height: 2560 });
    expect(String(inputs[1]!.prompt)).toContain("Diwali");
    expect(fake.inserted.map((row) => [row.preset, row.position, row.job_id])).toEqual([
      ["studio-white", 0, "job-1"],
      ["studio-white", 1, "job-1"],
      ["festive-diwali", 0, "job-2"],
      ["in-hand", 0, "job-3"],
    ]);
    expect(new Set(fake.inserted.map((row) => row.set_id)).size).toBe(1);
    expect(fake.submitted).toEqual(["job-1", "job-2", "job-3"]);
  });

  it("needs a product photo, enough credits and clean notes", async () => {
    fake.product = { ...fake.product!, product_images: [] };
    await expect(orderImageSet(order() as never)).rejects.toMatchObject({ code: "NO_PHOTO" });
    fake.product = { ...fake.product, product_images: [{ storage_key: "a.jpg", sort_order: 0 }] };
    fake.balance = 39;
    await expect(orderImageSet(order() as never)).rejects.toMatchObject({ code: "NO_CREDITS" });
    fake.balance = 500;
    fake.flagged = ["cures"];
    await expect(orderImageSet(order({ notes: "cures acne" }) as never)).rejects.toMatchObject({
      code: "BLOCKED",
    });
    await expect(orderImageSet(order({ presets: [] }) as never)).rejects.toMatchObject({
      code: "INVALID",
    });
    expect(fake.jobs).toHaveLength(0);
  });

  it("keeps the scenes that started when credits run out half-way", async () => {
    fake.failFrom = 2;
    const result = await orderImageSet(order() as never);
    expect(result.started).toBe(3);
    fake.jobs = [];
    fake.failFrom = 0;
    await expect(orderImageSet(order() as never)).rejects.toMatchObject({ code: "NO_CREDITS" });
  });
});

describe("tools", () => {
  it("removes backgrounds and upscales at the model's price, keeping PNGs PNG", async () => {
    await runImageTool({ workspaceId: WS, userId: "u1", imageId: "img-1", tool: "cutout" });
    expect(fake.jobs[0]).toMatchObject({
      modelId: "m-bria",
      credits: 5,
      input: { image_url: "https://media.test/workspaces/w/jobs/j/output-1.jpg" },
    });
    expect(fake.inserted[0]).toMatchObject({
      kind: "cutout",
      source_image_id: "img-1",
      product_id: "p1",
    });

    fake.item = ready({ kind: "cutout", content_type: "image/png" });
    await runImageTool({ workspaceId: WS, userId: "u1", imageId: "img-1", tool: "upscale" });
    expect(fake.jobs[1]!.input).toMatchObject({ upscale_factor: 2, output_format: "png" });
  });

  it("refuses items that aren't ready or too big", async () => {
    fake.item = ready({ status: "generating" });
    await expect(
      runImageTool({ workspaceId: WS, userId: "u1", imageId: "img-1", tool: "cutout" }),
    ).rejects.toMatchObject({ code: "NOT_READY" });
    fake.item = ready({ width: 4096, height: 4096 });
    await expect(
      runImageTool({ workspaceId: WS, userId: "u1", imageId: "img-1", tool: "upscale" }),
    ).rejects.toMatchObject({ code: "INVALID" });
    expect(fake.jobs).toHaveLength(0);
  });

  it("animates an image: price per 5 seconds, no sound", async () => {
    await animateImage({ workspaceId: WS, userId: "u1", imageId: "img-1", seconds: 10 });
    expect(fake.jobs[0]).toMatchObject({ kind: "broll", modelId: "m-kling", credits: 150 });
    expect(fake.jobs[0]!.input).toMatchObject({ duration: "10", generate_audio: false });
    expect(fake.inserted[0]).toMatchObject({ kind: "video", aspect: "4:5" });
  });
});

describe("creatives and delete", () => {
  const KEY = `workspaces/${WS}/creatives/3f9a1c2b-0000-4000-8000-000000000001.png`;

  it("saves a creative uploaded to this workspace, after checking its text", async () => {
    await saveCreative({
      workspaceId: WS,
      userId: "u1",
      sourceImageId: "img-1",
      key: KEY,
      shape: "9:16",
      texts: { headline: "Glow this Diwali" },
    });
    expect(fake.inserted[0]).toMatchObject({
      kind: "creative",
      status: "ready",
      storage_key: KEY,
      width: 1080,
      height: 1920,
      product_id: "p1",
    });
  });

  it("refuses other workspaces' files and flagged text (and deletes the upload)", async () => {
    const save = { workspaceId: WS, userId: "u1", sourceImageId: "img-1", shape: "1:1" as const };
    await expect(
      saveCreative({ ...save, key: "workspaces/other/creatives/x.png", texts: {} }),
    ).rejects.toMatchObject({ code: "INVALID" });
    fake.flagged = ["cures"];
    await expect(
      saveCreative({ ...save, key: KEY, texts: { subline: "cures acne in 3 days" } }),
    ).rejects.toMatchObject({ code: "BLOCKED" });
    expect(fake.deletedFiles).toEqual([KEY]);
    expect(fake.inserted).toHaveLength(0);
    expect(fake.audit).toMatchObject([
      { action: "moderation.text_blocked", details: { surface: "creative_text" } },
    ]);
  });

  it("deletes the row and its file, but not while it is being made", async () => {
    await deleteStudioImage(WS, "img-1");
    expect(fake.deletedRows).toEqual(["img-1"]);
    expect(fake.deletedFiles).toEqual(["workspaces/w/jobs/j/output-1.jpg"]);
    fake.item = ready({ status: "generating" });
    await expect(deleteStudioImage(WS, "img-1")).rejects.toMatchObject({ code: "BUSY" });
  });
});
