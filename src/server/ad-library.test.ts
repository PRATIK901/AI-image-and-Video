import { beforeEach, describe, expect, it, vi } from "vitest";
import { readAdFilters } from "@/lib/ad-library";

// listLibraryAds(): which filters reach the database, and how rows become cards.
// The query builder only records the calls; the rows are made up.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  calls: [] as unknown[][],
  projects: [] as Row[],
  hookMatches: [] as Row[],
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: (table: string) => {
      const query: Record<string, unknown> = {};
      for (const name of ["select", "eq", "neq", "gte", "ilike", "or", "order", "limit"]) {
        query[name] = (...args: unknown[]) => (fake.calls.push([table, name, ...args]), query);
      }
      query.then = (resolve: (value: unknown) => void) =>
        resolve({
          data: table === "ad_variants" ? fake.hookMatches : fake.projects,
          error: null,
        });
      return query;
    },
  }),
}));
vi.mock("@/lib/r2", () => ({
  publicUrlOrNull: (key: string | null | undefined) => (key ? `https://cdn/${key}` : null),
}));

const { listLibraryAds } = await import("./ad-library");
const NOW = new Date("2026-12-19T10:00:00Z");
const calls = (name: string) => fake.calls.filter((call) => call[1] === name);

const project = (id: string, variants: Row[]): Row => ({
  id,
  name: `Ad ${id}`,
  created_at: "2026-12-18T10:00:00Z",
  share_id: id === "p1" ? "x".repeat(22) : null,
  language: "en",
  tier: "standard",
  products: { name: "Glow Serum" },
  ad_variants: variants,
});

beforeEach(() => {
  fake.calls = [];
  fake.hookMatches = [];
  fake.projects = [
    project("p1", [
      { kind: "hook", status: "rendering", thumbnail_key: null, outputs: {}, created_at: "2" },
      {
        kind: "original",
        status: "ready",
        thumbnail_key: "poster.jpg",
        outputs: { "1:1": "a-1x1.mp4", "9:16": "a-9x16.mp4" },
        created_at: "1",
      },
    ]),
    project("p2", [
      { kind: "original", status: "failed", thumbnail_key: null, outputs: {}, created_at: "1" },
    ]),
  ];
});

describe("listLibraryAds", () => {
  it("turns each ad project into a card with the main ad's poster and preview", async () => {
    const { ads, more } = await listLibraryAds("ws-1", readAdFilters({}), NOW);
    expect(more).toBe(false);
    expect(ads[0]).toEqual({
      id: "p1",
      name: "Ad p1",
      createdAt: "2026-12-18T10:00:00Z",
      productName: "Glow Serum",
      language: "en",
      tier: "standard",
      state: "rendering",
      ready: 1,
      total: 2,
      poster: "https://cdn/poster.jpg",
      preview: "https://cdn/a-9x16.mp4",
      shared: true,
    });
    expect(ads[1]).toMatchObject({ state: "failed", poster: null, preview: null, shared: false });
    // never drafts, always this workspace, newest first, one extra row to know if there's more
    expect(calls("eq")).toContainEqual(["ad_projects", "eq", "workspace_id", "ws-1"]);
    expect(calls("neq")).toEqual([["ad_projects", "neq", "status", "draft"]]);
    expect(calls("order")).toEqual([["ad_projects", "order", "created_at", { ascending: false }]]);
    expect(calls("limit")).toEqual([["ad_projects", "limit", 25]]);
  });

  it("sends every filter, and searches names and hooks", async () => {
    fake.hookMatches = [{ project_id: "p9" }, { project_id: "p9" }];
    await listLibraryAds(
      "ws-1",
      readAdFilters({
        product: "00000000-0000-4000-8000-0000000000a1",
        language: "hi",
        tier: "hd",
        date: "7d",
        q: "dry, skin",
        sort: "name",
      }),
      NOW,
    );
    expect(calls("eq")).toEqual(
      expect.arrayContaining([
        ["ad_projects", "eq", "product_id", "00000000-0000-4000-8000-0000000000a1"],
        ["ad_projects", "eq", "settings->>language", "hi"],
        ["ad_projects", "eq", "settings->>tier", "hd"],
      ]),
    );
    expect(calls("gte")).toEqual([
      ["ad_projects", "gte", "created_at", "2026-12-12T10:00:00.000Z"],
    ]);
    expect(calls("ilike")).toEqual([["ad_variants", "ilike", "hook_text", "%dry, skin%"]]);
    expect(calls("or")).toEqual([["ad_projects", "or", 'name.ilike."%dry, skin%",id.in.(p9)']]);
    expect(calls("order")[0]).toEqual(["ad_projects", "order", "name"]);
  });

  it("says when there are more ads than shown", async () => {
    fake.projects = Array.from({ length: 25 }, (_, index) => project(`p${index}`, []));
    const { ads, more } = await listLibraryAds("ws-1", readAdFilters({}), NOW);
    expect(ads).toHaveLength(24);
    expect(more).toBe(true);
  });
});
