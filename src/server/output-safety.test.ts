import { beforeEach, describe, expect, it, vi } from "vitest";

// The output safety check with fal, the models table and the audit log replaced by fakes.

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  calls: [] as [string, Record<string, unknown>][],
  unsafe: new Set<string>(),
  models: true,
  logged: [] as [string, Record<string, unknown>, Record<string, unknown>][],
}));
vi.mock("@/lib/providers/fal", () => ({
  runFal: async (endpoint: string, input: Record<string, unknown>) => {
    fake.calls.push([endpoint, input]);
    if (endpoint === "fal-ai/ffmpeg-api/extract-frame") {
      return { output: { images: [{ url: `${input.video_url}.frame.jpg` }] } };
    }
    const urls = input.image_urls as string[];
    return { output: { has_nsfw_concepts: urls.map((url) => fake.unsafe.has(url)) } };
  },
}));
vi.mock("@/server/models", () => ({
  getEnabledModels: async (type: string) =>
    !fake.models
      ? []
      : type === "safety_check"
        ? [{ slug: "x-ailab-nsfw", endpoint_id: "fal-ai/x-ailab/nsfw" }]
        : [{ slug: "ffmpeg-extract-frame", endpoint_id: "fal-ai/ffmpeg-api/extract-frame" }],
}));
vi.mock("@/server/moderation", () => ({
  logModerationBlock: async (
    action: string,
    context: Record<string, unknown>,
    details: Record<string, unknown>,
  ) => {
    fake.logged.push([action, context, details]);
  },
}));

const { checkImageUrls, checkJobOutputs } = await import("./output-safety");
const job = { id: "job-1", workspace_id: "ws-1", kind: "image", ad_project_id: null };
const image = (n: number) => ({ key: `k/${n}.png`, url: `https://cdn/${n}.png` });

beforeEach(() => {
  fake.calls = [];
  fake.unsafe = new Set();
  fake.models = true;
  fake.logged = [];
});

describe("checkJobOutputs", () => {
  it("passes safe images, 10 per request", async () => {
    const files = Array.from({ length: 12 }, (_, index) => image(index + 1));
    expect(await checkJobOutputs(job, files)).toEqual({ allowed: true, checked: true });
    expect(fake.calls.map(([, input]) => (input.image_urls as string[]).length)).toEqual([10, 2]);
    expect(fake.logged).toEqual([]);
  });

  it("blocks an unsafe image and logs it", async () => {
    fake.unsafe.add("https://cdn/2.png");
    expect(await checkJobOutputs(job, [image(1), image(2)])).toEqual({
      allowed: false,
      flagged: ["https://cdn/2.png"],
    });
    expect(fake.logged[0]).toMatchObject([
      "moderation.output_blocked",
      { surface: "image_output", workspaceId: "ws-1", target: { table: "jobs", id: "job-1" } },
      { model: "x-ailab-nsfw", flagged: ["https://cdn/2.png"], checked: 2, kind: "image" },
    ]);
  });

  it("checks a studio video through its middle frame", async () => {
    const video = { key: "k/v.mp4", url: "https://cdn/v.mp4", contentType: "video/mp4" };
    fake.unsafe.add("https://cdn/v.mp4.frame.jpg");
    const verdict = await checkJobOutputs({ ...job, kind: "broll" }, [video]);
    expect(verdict).toEqual({ allowed: false, flagged: ["https://cdn/v.mp4"] });
    expect(fake.calls[0]).toEqual([
      "fal-ai/ffmpeg-api/extract-frame",
      { video_url: "https://cdn/v.mp4", frame_type: "middle" },
    ]);
  });

  it("skips jobs with nothing to show, and runs without a model only when switched off", async () => {
    expect(await checkJobOutputs({ ...job, kind: "voice" }, [image(1)])).toEqual({
      allowed: true,
      checked: false,
    });
    fake.models = false;
    expect(await checkJobOutputs(job, [image(1)])).toEqual({ allowed: true, checked: false });
    expect(fake.calls).toEqual([]);
  });
});

describe("checkImageUrls", () => {
  it("checks a render's poster", async () => {
    fake.unsafe.add("https://cdn/poster.jpg");
    const verdict = await checkImageUrls(["https://cdn/poster.jpg"], {
      surface: "ad_render",
      workspaceId: "ws-1",
    });
    expect(verdict.allowed).toBe(false);
  });
});
