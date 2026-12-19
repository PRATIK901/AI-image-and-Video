import { strFromU8, strToU8, unzipSync } from "fflate";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins for the signed-in user's database view (Row Level Security) and for R2.
vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const state = vi.hoisted(() => ({
  claims: { sub: "user-1" } as object | null,
  project: null as Row | null,
  variants: [] as Row[],
  read: [] as string[],
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        maybeSingle: async () => ({
          data: table === "products" ? { name: "Glow Serum" } : state.project,
        }),
        then: (resolve: (value: unknown) => void) =>
          resolve({ data: structuredClone(state.variants), error: null }),
      };
      return query;
    },
  }),
}));
vi.mock("@/lib/r2", () => ({
  getObjectStream: async (key: string) => {
    state.read.push(key);
    return new Blob([strToU8(`video ${key}`)]).stream();
  },
}));

const { GET } = await import("./route");

const AD = "00000000-0000-4000-8000-000000000789";
const call = (id = AD) =>
  GET(new Request(`http://localhost/api/ads/${id}/ab-pack`), {
    params: Promise.resolve({ adId: id }),
  });

beforeEach(() => {
  state.claims = { sub: "user-1" };
  state.project = { id: AD, name: "Serum ad", product_id: "p1" };
  state.read = [];
  state.variants = [
    {
      kind: "hook",
      hook_text: "Look what came today",
      language: "english",
      outputs: { "9:16": "r/v2-9x16.mp4" },
      duration_seconds: 18,
      status: "ready",
      created_at: "2",
    },
    {
      kind: "original",
      hook_text: "Dry skin?",
      language: "english",
      outputs: { "9:16": "r/v1-9x16.mp4", "1:1": "r/v1-1x1.mp4" },
      duration_seconds: 19.5,
      status: "ready",
      created_at: "1",
    },
    {
      kind: "hook",
      hook_text: "Still making",
      language: "english",
      outputs: {},
      duration_seconds: null,
      status: "generating",
      created_at: "3",
    },
  ];
});

describe("GET /api/ads/<id>/ab-pack", () => {
  it("streams a ZIP of every finished video, clearly named, plus the CSV", async () => {
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="glow-serum_ab-pack.zip"',
    );
    const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
    expect(Object.keys(files)).toEqual([
      "glow-serum_hook1_9x16.mp4",
      "glow-serum_hook1_1x1.mp4",
      "glow-serum_hook2_9x16.mp4",
      "glow-serum_ab-pack.csv",
    ]);
    expect(strFromU8(files["glow-serum_hook2_9x16.mp4"]!)).toBe("video r/v2-9x16.mp4");
    const csv = strFromU8(files["glow-serum_ab-pack.csv"]!);
    expect(csv).toContain('"glow-serum_hook2_9x16.mp4","Glow Serum - Hook 2 - 9:16","2"');
    expect(csv).toContain('"Look what came today"');
    expect(csv).not.toContain("Still making");
  });

  it("refuses visitors, unknown ads and ads with nothing finished", async () => {
    expect((await call("nope")).status).toBe(404);
    state.claims = null;
    expect((await call()).status).toBe(401);
    state.claims = { sub: "user-1" };
    state.project = null; // not theirs: RLS shows nothing
    expect((await call()).status).toBe(404);
    state.project = { id: AD, name: "Serum ad", product_id: "p1" };
    state.variants = state.variants.map((variant) => ({ ...variant, status: "generating" }));
    expect((await call()).status).toBe(409);
    expect(state.read).toEqual([]);
  });
});
