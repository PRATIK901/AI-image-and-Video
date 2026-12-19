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

const { handleRenderCallback } = await import("./renders");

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
      task("t-916", "9:16"),
      task("t-11", "1:1"),
      task("t-run", "4:5", { status: "running" }),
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
    expect(await handleRenderCallback("nope")).toMatchObject({ result: "ignored" });
    expect(await handleRenderCallback("t-run")).toMatchObject({ result: "ignored" });
    expect(variant().ai_label_embedded).toBe(false);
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
