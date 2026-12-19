import { beforeEach, describe, expect, it, vi } from "vitest";

// handleRenderCallback() against a tiny in-memory database.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({ tables: {} as Record<string, Row[]> }));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const filters: [string, unknown][] = [];
      let values: Row | null = null;
      const rows = () =>
        fake.tables[table]!.filter((row) => filters.every(([key, value]) => row[key] === value));
      const query = {
        select: () => query,
        update: (next: Row) => ((values = next), query),
        eq: (key: string, value: unknown) => (filters.push([key, value]), query),
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => void) => {
          rows().forEach((row) => Object.assign(row, values));
          resolve({ error: null });
        },
      };
      return query;
    },
  }),
}));

const advanced = vi.hoisted(() => [] as string[]);
vi.mock("@/server/orchestrator", () => ({
  advanceAd: async (projectId: string) => void advanced.push(projectId),
}));

const notified = vi.hoisted(() => [] as string[]);
vi.mock("@/server/notifications", () => ({
  notifyAdFinished: async (projectId: string) => void notified.push(projectId),
}));

const checked = vi.hoisted(() => ({ urls: [] as string[], allowed: true }));
vi.mock("@/lib/r2", () => ({ getPublicUrl: (key: string) => `https://cdn/${key}` }));
vi.mock("@/server/output-safety", () => ({
  checkImageUrls: async (urls: string[]) => {
    checked.urls.push(...urls);
    return checked.allowed ? { allowed: true, checked: true } : { allowed: false, flagged: urls };
  },
}));

const { checkRenderPoster, handleRenderCallback } = await import("./renders");

const task = (id: string, format: string, extra: Row = {}): Row => ({
  id,
  ad_variant_id: "v1",
  format,
  status: "succeeded",
  poster_key: `poster-${format}.jpg`,
  duration_seconds: 21.5,
  captions: [{ text: `Lines of ${format}`, start: 0, end: 1 }],
  ...extra,
});

beforeEach(() => {
  fake.tables = {
    render_tasks: [
      task("t-916", "9:16", { ad_project_id: "p1" }),
      task("t-11", "1:1", { ad_project_id: "p1" }),
      task("t-run", "4:5", { status: "running", ad_project_id: "p1" }),
      task("t-bad", "4:5", { status: "failed", ad_project_id: "p1" }),
    ],
    ad_variants: [
      {
        id: "v1",
        formats: ["9:16", "1:1"],
        thumbnail_key: null,
        captions: null,
        ai_label_embedded: false,
      },
    ],
  };
});

const variant = () => fake.tables.ad_variants![0]!;

describe("handleRenderCallback", () => {
  it("saves the poster, length and AI label; the first format's poster wins", async () => {
    expect(await handleRenderCallback("t-11")).toEqual({ result: "saved", status: "succeeded" });
    expect(variant()).toMatchObject({
      thumbnail_key: "poster-1:1.jpg",
      duration_seconds: 21.5,
      ai_label_embedded: true,
    });
    await handleRenderCallback("t-916");
    expect(variant().thumbnail_key).toBe("poster-9:16.jpg");
    await handleRenderCallback("t-11"); // a repeat doesn't replace the 9:16 poster
    expect(variant().thumbnail_key).toBe("poster-9:16.jpg");
  });

  it("copies the caption lines, the first format's winning", async () => {
    await handleRenderCallback("t-11");
    expect(variant().captions).toEqual([{ text: "Lines of 1:1", start: 0, end: 1 }]);
    await handleRenderCallback("t-916");
    await handleRenderCallback("t-11");
    expect(variant().captions).toEqual([{ text: "Lines of 9:16", start: 0, end: 1 }]);
  });

  it("ignores unknown and unfinished tasks", async () => {
    notified.length = 0;
    expect(await handleRenderCallback("nope")).toMatchObject({ result: "ignored" });
    expect(await handleRenderCallback("t-run")).toMatchObject({ result: "ignored" });
    expect(variant().ai_label_embedded).toBe(false);
    expect(notified).toEqual([]);
  });

  it("asks for the ad email after every finished or failed render", async () => {
    notified.length = 0;
    await handleRenderCallback("t-916");
    expect(await handleRenderCallback("t-bad")).toEqual({ result: "saved", status: "failed" });
    expect(notified).toEqual(["p1", "p1"]);
  });
});

describe("a translation's lip-sync prep task", () => {
  it("moves the translation on when the cut ended, and saves nothing on the ad", async () => {
    fake.tables.render_tasks!.push(
      task("prep", "9:16", { kind: "lipsync_prep", ad_project_id: "p1", poster_key: null }),
      task("prep-running", "9:16", {
        kind: "lipsync_prep",
        ad_project_id: "p1",
        status: "running",
      }),
    );
    const before = JSON.stringify(fake.tables.ad_variants);
    expect(await handleRenderCallback("prep")).toEqual({ result: "saved", status: "succeeded" });
    expect(await handleRenderCallback("prep-running")).toMatchObject({ result: "ignored" });
    expect(advanced).toEqual(["p1"]);
    expect(JSON.stringify(fake.tables.ad_variants)).toBe(before);
  });
});

describe("checkRenderPoster", () => {
  const folder = "workspaces/ws-1/renders/v1/";
  beforeEach(() => {
    checked.urls = [];
    checked.allowed = true;
    fake.tables.render_tasks!.push({
      id: "t-check",
      workspace_id: "ws-1",
      ad_project_id: "p1",
      ad_variant_id: "v1",
      kind: "render",
      status: "running",
    });
  });

  it("checks the task's own poster", async () => {
    expect(await checkRenderPoster("t-check", `${folder}poster-9x16-abc.jpg`)).toEqual({
      result: "checked",
      allowed: true,
    });
    expect(checked.urls).toEqual([`https://cdn/${folder}poster-9x16-abc.jpg`]);
    checked.allowed = false;
    expect(await checkRenderPoster("t-check", `${folder}poster-9x16-abc.jpg`)).toMatchObject({
      allowed: false,
    });
  });

  it("never checks files of other ads, odd paths or tasks that aren't running", async () => {
    for (const key of [
      "workspaces/ws-2/renders/v1/poster.jpg",
      `${folder}../../other/poster.jpg`,
      `${folder}ad.mp4`,
    ]) {
      expect(await checkRenderPoster("t-check", key)).toMatchObject({ result: "ignored" });
    }
    expect(await checkRenderPoster("t-916", `${folder}poster.jpg`)).toMatchObject({
      result: "ignored",
    });
    expect(await checkRenderPoster("nope", `${folder}poster.jpg`)).toMatchObject({
      result: "ignored",
    });
    expect(checked.urls).toEqual([]);
  });
});
