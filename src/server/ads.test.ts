import { beforeEach, describe, expect, it, vi } from "vitest";

// Share links, rename, duplicate and delete of a started ad, against a tiny fake database
// (the user's client and the admin client see the same rows here) and a fake R2.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  deleted: [] as string[],
  failFolder: null as string | null,
  drafts: [] as Row[],
}));

function client() {
  return {
    from: (table: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      let action: { kind: "update"; values: Row } | { kind: "delete" } | null = null;
      const rows = () =>
        (fake.tables[table] ??= []).filter((row) => filters.every((ok) => ok(row)));
      const run = () => {
        const matched = rows();
        const change = action;
        if (change?.kind === "update") matched.forEach((row) => Object.assign(row, change.values));
        if (action?.kind === "delete") {
          fake.tables[table] = fake.tables[table]!.filter((row) => !matched.includes(row));
        }
        return matched;
      };
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => (
          filters.push((row) => row[column] === value),
          query
        ),
        neq: (column: string, value: unknown) => (
          filters.push((row) => row[column] !== value),
          query
        ),
        is: (column: string, value: unknown) => (
          filters.push((row) => row[column] === value),
          query
        ),
        update: (values: Row) => ((action = { kind: "update", values }), query),
        delete: () => ((action = { kind: "delete" }), query),
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => void) => resolve({ data: run(), error: null }),
      };
      return query;
    },
  };
}

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => client() }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => client() }));
vi.mock("@/lib/r2", () => ({
  deletePrefix: async (prefix: string) => {
    if (prefix === fake.failFolder) throw new Error("R2 down");
    fake.deleted.push(prefix);
    return 2;
  },
}));
vi.mock("@/server/drafts", () => ({
  insertDraft: async (workspaceId: string, userId: string, fields: Row) => {
    fake.drafts.push({ workspaceId, userId, ...fields });
    return "draft-1";
  },
}));

const ads = await import("./ads");
const WS = "ws-1";

beforeEach(() => {
  fake.deleted = [];
  fake.failFolder = null;
  fake.drafts = [];
  fake.tables = {
    ad_projects: [
      {
        id: "p1",
        workspace_id: WS,
        name: "Glow serum ad",
        status: "active",
        share_id: null,
        settings: { step: 7, tier: "hd", productId: null },
      },
      { id: "d1", workspace_id: WS, name: "Draft", status: "draft", share_id: null, settings: {} },
    ],
    ad_variants: [
      { id: "v1", project_id: "p1", workspace_id: WS, status: "ready" },
      { id: "v2", project_id: "p1", workspace_id: WS, status: "failed" },
    ],
    jobs: [{ id: "j1", ad_project_id: "p1", workspace_id: WS, status: "succeeded" }],
  };
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const project = () => fake.tables.ad_projects!.find((row) => row.id === "p1")!;

describe("share links", () => {
  it("makes one long random link and keeps it until sharing stops", async () => {
    const url = await ads.shareAd(WS, "p1");
    const shareId = project().share_id as string;
    expect(shareId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(url).toBe(`http://localhost:3000/v/${shareId}`);
    expect(await ads.shareAd(WS, "p1")).toBe(url);
    await ads.stopSharingAd(WS, "p1");
    expect(project().share_id).toBeNull();
    expect(ads.newShareId()).not.toBe(ads.newShareId());
  });

  it("won't share drafts or other workspaces' ads", async () => {
    await expect(ads.shareAd(WS, "d1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(ads.shareAd("other", "p1")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("rename / duplicate", () => {
  it("renames with a tidy name of 1–120 letters", async () => {
    expect(await ads.renameAd(WS, "p1", "  Diwali   push ")).toBe("Diwali push");
    expect(project().name).toBe("Diwali push");
    await expect(ads.renameAd(WS, "p1", "   ")).rejects.toMatchObject({ code: "INVALID" });
    await expect(ads.renameAd(WS, "p1", "x".repeat(121))).rejects.toMatchObject({
      code: "INVALID",
    });
    await expect(ads.renameAd(WS, "d1", "x")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("copies the ad's choices into a new draft at the first step", async () => {
    expect(await ads.duplicateAd(WS, "user-1", "p1")).toBe("draft-1");
    expect(fake.drafts[0]).toMatchObject({
      workspaceId: WS,
      userId: "user-1",
      name: "Copy of Glow serum ad",
      settings: { step: 1, tier: "hd" },
    });
    expect(ads.copyName("x".repeat(120))).toHaveLength(120);
  });
});

describe("deleteAd", () => {
  it("deletes the rows, then every folder of its videos and job files", async () => {
    expect(await ads.deleteAd(WS, "p1")).toEqual({ files: 6 });
    expect(fake.tables.ad_projects!.map((row) => row.id)).toEqual(["d1"]);
    expect(fake.deleted).toEqual([
      "workspaces/ws-1/renders/v1/",
      "workspaces/ws-1/renders/v2/",
      "workspaces/ws-1/jobs/j1/",
    ]);
  });

  it("keeps going when one folder can't be deleted", async () => {
    fake.failFolder = "workspaces/ws-1/renders/v1/";
    expect(await ads.deleteAd(WS, "p1")).toEqual({ files: 4 });
    expect(console.error).toHaveBeenCalled();
  });

  it("refuses while anything is still being made, and unknown ads", async () => {
    fake.tables.jobs![0]!.status = "running";
    await expect(ads.deleteAd(WS, "p1")).rejects.toMatchObject({ code: "BUSY" });
    fake.tables.jobs![0]!.status = "succeeded";
    fake.tables.ad_variants![1]!.status = "rendering";
    await expect(ads.deleteAd(WS, "p1")).rejects.toMatchObject({ code: "BUSY" });
    await expect(ads.deleteAd("other", "p1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(fake.tables.ad_projects).toHaveLength(2);
    expect(fake.deleted).toEqual([]);
  });
});
