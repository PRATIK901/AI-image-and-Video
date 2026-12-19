import { beforeEach, describe, expect, it, vi } from "vitest";

// The public share page's data: only finished videos, numbered like the app.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  project: null as Row | null,
  variants: [] as Row[],
  asked: [] as unknown[],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: (...args: unknown[]) => (fake.asked.push([table, ...args]), query),
        neq: () => query,
        order: () => query,
        maybeSingle: async () => ({ data: fake.project }),
        then: (resolve: (value: unknown) => void) => resolve({ data: fake.variants }),
      };
      return query;
    },
  }),
}));
vi.mock("@/lib/r2", () => ({ mediaBaseOrNull: () => "https://cdn" }));

const { getSharedAd } = await import("./shared-ads");
const SHARE = "AbCdEfGhIjKlMnOpQrStUv";

beforeEach(() => {
  fake.asked = [];
  fake.project = { id: "p1", products: { name: "Glow Serum", brand: "Glow Labs" } };
  fake.variants = [
    {
      id: "v2",
      created_at: "2",
      parent_variant_id: null,
      language: "english",
      kind: "hook",
      hook_text: "Look",
      status: "ready",
      outputs: { "9:16": "b.mp4" },
      thumbnail_key: null,
      formats: ["9:16"],
    },
    {
      id: "v1",
      created_at: "1",
      parent_variant_id: null,
      language: "english",
      kind: "original",
      hook_text: "Dry skin?",
      status: "ready",
      outputs: { "9:16": "a.mp4" },
      thumbnail_key: "a.jpg",
      formats: ["9:16", "1:1"],
    },
    {
      id: "v3",
      created_at: "3",
      parent_variant_id: null,
      language: "english",
      kind: "hook",
      hook_text: "Not yet",
      status: "rendering",
      outputs: {},
      thumbnail_key: null,
      formats: ["9:16"],
    },
  ];
});

describe("getSharedAd", () => {
  it("shows the product name and only the finished versions", async () => {
    expect(await getSharedAd(SHARE)).toEqual({
      title: "Glow Serum",
      brand: "Glow Labs",
      versions: [
        {
          id: "v1",
          label: "Hook 1",
          hook: "Dry skin?",
          poster: "https://cdn/a.jpg",
          sources: { "9:16": "https://cdn/a.mp4" },
          formats: ["9:16", "1:1"],
        },
        {
          id: "v2",
          label: "Hook 2",
          hook: "Look",
          poster: null,
          sources: { "9:16": "https://cdn/b.mp4" },
          formats: ["9:16"],
        },
      ],
    });
    expect(fake.asked[0]).toEqual(["ad_projects", "share_id", SHARE]);
  });

  it("finds nothing for a bad link or a stopped share", async () => {
    expect(await getSharedAd("short")).toBeNull();
    expect(await getSharedAd("x".repeat(22) + "'; drop")).toBeNull();
    expect(fake.asked).toEqual([]);
    fake.project = null;
    expect(await getSharedAd(SHARE)).toBeNull();
  });
});
