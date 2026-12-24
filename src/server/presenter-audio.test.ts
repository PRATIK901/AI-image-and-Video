import { beforeEach, describe, expect, it, vi } from "vitest";

// The voice-over a presenter job is sent: padded to 5.5 s for H3 (via a fake R2), unchanged for
// other models, long voice-overs and files that can't be read.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  job: null as Row | null,
  file: null as Uint8Array | null,
  uploads: [] as { key: string; bytes: Uint8Array; options: Row }[],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: fake.job, error: null }),
    };
    return { from: () => query };
  },
}));
vi.mock("@/lib/r2", () => ({
  getObject: async () => {
    if (!fake.file) throw new Error("missing");
    const bytes = fake.file;
    return {
      stream: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      }),
      size: bytes.length,
    };
  },
  uploadBuffer: async (key: string, bytes: Uint8Array, options: Row) => {
    fake.uploads.push({ key, bytes, options });
    return { key, url: `https://media.test/${key}` };
  },
}));

const { presenterAudioUrl } = await import("./presenter-audio");
const { mp3Seconds } = await import("@/lib/mp3-pad");

// MPEG-1 Layer III frames, 36 ms each
const frame = new Uint8Array(576).fill(0x55);
frame.set([0xff, 0xfb, 0x98, 0xc4]);
const mp3 = (frames: number) => {
  const out = new Uint8Array(576 * frames);
  for (let index = 0; index < frames; index += 1) out.set(frame, index * 576);
  return out;
};

const voice = {
  key: "workspaces/w1/jobs/voice-job/voice.mp3",
  url: "https://media.test/voice.mp3",
};
const h3 = {
  workspace_id: "w1",
  kind: "avatar",
  models: { endpoint_id: "minimax/h3-max/lip-sync/image-to-video" },
};

beforeEach(() => {
  fake.job = h3;
  fake.file = mp3(84); // 3 s
  fake.uploads = [];
});

describe("presenterAudioUrl", () => {
  it("sends H3 a copy of a short voice-over with silence added, saved next to the job", async () => {
    const url = await presenterAudioUrl("job-1", voice);
    expect(fake.uploads).toHaveLength(1);
    const [upload] = fake.uploads;
    expect(upload!.key).toBe("workspaces/w1/jobs/job-1/voice-padded.mp3");
    expect(upload!.options).toEqual({ contentType: "audio/mpeg", aiGenerated: true });
    expect(mp3Seconds(upload!.bytes)).toBeGreaterThanOrEqual(5.5);
    expect(url).toBe(`https://media.test/${upload!.key}`);
  });

  it("sends the voice-over as it is when it's long enough or the model has no minimum", async () => {
    fake.file = mp3(200); // 7.2 s
    expect(await presenterAudioUrl("job-1", voice)).toBe(voice.url);
    fake.file = mp3(84);
    fake.job = { ...h3, models: { endpoint_id: "fal-ai/kling-video/ai-avatar/v2/standard" } };
    expect(await presenterAudioUrl("job-1", voice)).toBe(voice.url);
    expect(fake.uploads).toHaveLength(0);
  });

  it("falls back to the original when the file can't be read or isn't an MP3", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fake.file = null;
    expect(await presenterAudioUrl("job-1", voice)).toBe(voice.url);
    fake.file = new Uint8Array(1000);
    expect(await presenterAudioUrl("job-1", voice)).toBe(voice.url);
    expect(fake.uploads).toHaveLength(0);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});
