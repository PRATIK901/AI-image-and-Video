import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins: the current workspace, R2 and the database.
const WS = "11111111-1111-4111-8111-111111111111";
const LOGO = `workspaces/${WS}/logos/0f8fad5b-d9cb-469f-a165-70867728950e.png`;
const OLD = `workspaces/${WS}/logos/7c9e6679-7425-40de-944b-e07fc1f90ae7.png`;

const state = vi.hoisted(() => ({
  stored: null as { size: number; contentType: string | null } | null | "down",
  kit: null as { id: string; logo_key: string | null } | null,
  deleted: [] as string[],
  writes: [] as [string, unknown][],
  refreshed: 0,
}));

vi.mock("next/cache", () => ({ refresh: () => (state.refreshed += 1) }));
vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ workspace: { id: WS, name: "Glow Labs" } }),
}));
vi.mock("@/lib/r2", () => ({
  getObjectInfo: async () => {
    if (state.stored === "down") throw new Error("R2_BUCKET is missing");
    return state.stored;
  },
  deleteObject: async (key: string) => void state.deleted.push(key),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: state.kit }),
        update: (values: unknown) => {
          state.writes.push(["update", values]);
          return { eq: async () => ({ error: null }) };
        },
        insert: async (values: unknown) => {
          state.writes.push(["insert", values]);
          return { error: null };
        },
      };
      return query;
    },
  }),
}));

const { saveBrandLogo } = await import("./actions");
const upload = (key = LOGO) => ({ kind: "logo" as const, key, publicUrl: `https://cdn/${key}` });

beforeEach(() => {
  state.stored = { size: 40_000, contentType: "image/png" };
  state.kit = null;
  state.deleted = [];
  state.writes = [];
  state.refreshed = 0;
});

describe("saveBrandLogo", () => {
  it("makes a default brand kit with the logo when there is none", async () => {
    expect(await saveBrandLogo(upload())).toBeUndefined();
    expect(state.writes).toEqual([
      ["insert", { workspace_id: WS, name: "Glow Labs", is_default: true, logo_key: LOGO }],
    ]);
    expect(state.refreshed).toBe(1);
  });

  it("replaces the logo of the default kit and deletes the old file", async () => {
    state.kit = { id: "kit-1", logo_key: OLD };
    await saveBrandLogo(upload());
    expect(state.writes).toEqual([["update", { logo_key: LOGO }]]);
    expect(state.deleted).toEqual([OLD]);
  });

  it("refuses a key from another workspace or folder", async () => {
    const other = LOGO.replace(WS, "22222222-2222-4222-8222-222222222222");
    expect(await saveBrandLogo(upload(other))).toEqual({
      error: "This upload doesn't belong to your workspace.",
    });
    expect(await saveBrandLogo(upload(LOGO.replace("/logos/", "/products/")))).toMatchObject({
      error: expect.any(String),
    });
    expect(state.writes).toEqual([]);
  });

  it("refuses an upload that never arrived", async () => {
    state.stored = null;
    expect(await saveBrandLogo(upload())).toEqual({
      error: "The upload didn't arrive. Please try again.",
    });
  });

  it("explains when file storage can't be reached", async () => {
    state.stored = "down";
    expect(await saveBrandLogo(upload())).toEqual({
      error: "File storage isn't available right now. Please try again later.",
    });
    expect(state.writes).toEqual([]);
  });

  it("deletes a stored file that breaks the rules (e.g. bigger than signed)", async () => {
    state.stored = { size: 9 * 1024 * 1024, contentType: "image/png" };
    expect(await saveBrandLogo(upload())).toEqual({
      error: "Logo must be 2 MB or smaller (this one is 9 MB).",
    });
    expect(state.deleted).toEqual([LOGO]);
    expect(state.writes).toEqual([]);
  });
});
