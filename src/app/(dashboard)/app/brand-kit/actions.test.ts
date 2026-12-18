import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_BRAND_KITS } from "@config/brand-kit";

// Stand-ins: the current workspace, R2, redirects and a tiny in-memory brand_kits table.
const WS = "11111111-1111-4111-8111-111111111111";
const OTHER_WS = "22222222-2222-4222-8222-222222222222";
const KIT_A = "00000000-0000-4000-8000-000000000071";
const KIT_B = "00000000-0000-4000-8000-000000000072";
const KIT_OTHER = "00000000-0000-4000-8000-000000000073";
const LOGO = `workspaces/${WS}/logos/0f8fad5b-d9cb-469f-a165-70867728950e.png`;
const OLD = `workspaces/${WS}/logos/7c9e6679-7425-40de-944b-e07fc1f90ae7.png`;

type Kit = Record<string, unknown> & { id: string; workspace_id: string };

const state = vi.hoisted(() => ({
  kits: [] as Kit[],
  stored: null as { size: number; contentType: string | null } | null | "down",
  deleted: [] as string[],
  writes: [] as [string, unknown][],
  rpc: [] as [string, unknown][],
  refreshed: 0,
}));

vi.mock("next/cache", () => ({ refresh: () => (state.refreshed += 1) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  },
}));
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
    rpc: async (name: string, args: unknown) => (state.rpc.push([name, args]), { error: null }),
    from: () => {
      const filters: Record<string, unknown> = {};
      let op: "select" | "insert" | "update" | "delete" = "select";
      let payload: Record<string, unknown> = {};
      const matching = () =>
        state.kits.filter((kit) =>
          Object.entries(filters).every(([column, value]) => kit[column] === value),
        );
      const run = () => {
        if (op === "insert") {
          const kit = { id: `00000000-0000-4000-8000-0000000001${state.kits.length}`, ...payload };
          state.kits.push(kit as Kit);
          state.writes.push(["insert", payload]);
          return { data: { id: kit.id }, error: null };
        }
        if (op === "update") {
          matching().forEach((kit) => Object.assign(kit, payload));
          state.writes.push(["update", payload]);
          return { data: null, error: null };
        }
        if (op === "delete") {
          const gone = new Set(matching());
          state.kits = state.kits.filter((kit) => !gone.has(kit));
          state.writes.push(["delete", filters.id]);
          return { data: null, error: null };
        }
        const rows = matching().map((kit) => ({ ...kit })); // copies, like a real database
        return { data: rows, count: rows.length, error: null };
      };
      const query = {
        select: () => query,
        insert: (values: Record<string, unknown>) => ((op = "insert"), (payload = values), query),
        update: (values: Record<string, unknown>) => ((op = "update"), (payload = values), query),
        delete: () => ((op = "delete"), query),
        eq: (column: string, value: unknown) => ((filters[column] = value), query),
        order: () => query,
        limit: () => query,
        single: async () => run(),
        maybeSingle: async () => {
          const result = run();
          return { data: Array.isArray(result.data) ? (result.data[0] ?? null) : result.data };
        },
        then: (resolve: (value: unknown) => void) => resolve(run()),
      };
      return query;
    },
  }),
}));

const actions = await import("./actions");
const { createBrandKit, saveBrandKit, saveKitLogo, removeKitLogo } = actions;
const { setDefaultBrandKit, deleteBrandKit } = actions;

const upload = (key = LOGO) => ({ kind: "logo" as const, key, publicUrl: `https://cdn/${key}` });
const kitById = (id: string) => state.kits.find((kit) => kit.id === id);
const form = {
  name: "  Glow Labs  ",
  primaryColor: "#ff5a1f",
  secondaryColor: "#06B6D4",
  accentColor: "#FACC15",
  font: "baloo-2" as const,
  tone: "desi" as const,
  ctaText: "Order on WhatsApp",
  endCardStyle: "gradient" as const,
  website: "glowlabs.in/shop/",
  instagram: "@glow.labs",
};

beforeEach(() => {
  state.kits = [
    { id: KIT_A, workspace_id: WS, is_default: true, logo_key: OLD, logo_dark_key: null },
    { id: KIT_B, workspace_id: WS, is_default: false, logo_key: null, logo_dark_key: OLD },
    {
      id: KIT_OTHER,
      workspace_id: OTHER_WS,
      is_default: true,
      logo_key: null,
      logo_dark_key: null,
    },
  ];
  state.stored = { size: 40_000, contentType: "image/png" };
  state.deleted = [];
  state.writes = [];
  state.rpc = [];
  state.refreshed = 0;
});

describe("createBrandKit", () => {
  it("makes the first kit the default, named after the workspace, and opens it", async () => {
    state.kits = [];
    await expect(createBrandKit()).rejects.toMatchObject({
      url: expect.stringMatching(/^\/app\/brand-kit\?kit=/),
    });
    expect(state.writes[0]).toEqual([
      "insert",
      expect.objectContaining({
        workspace_id: WS,
        name: "Glow Labs",
        is_default: true,
        font: "poppins",
        cta_text: "Shop now",
        end_card_style: "minimal",
        tone_of_voice: "fun",
      }),
    ]);
  });

  it("adds more kits for agencies, not as the default", async () => {
    await expect(createBrandKit()).rejects.toMatchObject({ url: expect.any(String) });
    expect(state.writes[0]).toEqual([
      "insert",
      expect.objectContaining({ name: "Brand kit 3", is_default: false }),
    ]);
  });

  it(`stops at ${MAX_BRAND_KITS} kits`, async () => {
    state.kits = Array.from({ length: MAX_BRAND_KITS }, (_, index) => ({
      id: `kit-${index}`,
      workspace_id: WS,
    }));
    expect(await createBrandKit()).toEqual({
      error: `You can have up to ${MAX_BRAND_KITS} brand kits in a workspace.`,
    });
    expect(state.writes).toEqual([]);
  });
});

describe("saveBrandKit", () => {
  it("saves the cleaned-up values", async () => {
    expect(await saveBrandKit(KIT_A, form)).toBeUndefined();
    expect(state.writes).toEqual([
      [
        "update",
        {
          name: "Glow Labs",
          primary_color: "#FF5A1F",
          secondary_color: "#06B6D4",
          accent_color: "#FACC15",
          font: "baloo-2",
          tone_of_voice: "desi",
          cta_text: "Order on WhatsApp",
          end_card_style: "gradient",
          website_url: "https://glowlabs.in/shop",
          instagram_handle: "glow.labs",
        },
      ],
    ]);
    expect(state.refreshed).toBe(1);
  });

  it("refuses bad values without saving", async () => {
    expect(await saveBrandKit(KIT_A, { ...form, ctaText: "  " })).toEqual({
      error: "Please enter the button text.",
    });
    expect(await saveBrandKit(KIT_A, { ...form, font: "comic-sans" as "poppins" })).toEqual({
      error: "Please choose a caption font.",
    });
    expect(state.writes).toEqual([]);
  });

  it("only changes kits of the current workspace", async () => {
    const notFound = { error: expect.stringContaining("doesn't exist") };
    expect(await saveBrandKit(KIT_OTHER, form)).toEqual(notFound);
    expect(await saveBrandKit("not-a-uuid", form)).toEqual(notFound);
    expect(state.writes).toEqual([]);
  });
});

describe("saveKitLogo", () => {
  it("saves a dark-background logo and deletes the old file", async () => {
    expect(await saveKitLogo(KIT_B, "dark", upload())).toBeUndefined();
    expect(state.writes).toEqual([["update", { logo_dark_key: LOGO }]]);
    expect(state.deleted).toEqual([OLD]);
    expect(state.refreshed).toBe(1);
  });

  it("saves a light-background logo in logo_key", async () => {
    await saveKitLogo(KIT_B, "light", upload());
    expect(kitById(KIT_B)).toMatchObject({ logo_key: LOGO, logo_dark_key: OLD });
    expect(state.deleted).toEqual([]);
  });

  it("refuses a key from another workspace or folder", async () => {
    const other = LOGO.replace(WS, OTHER_WS);
    expect(await saveKitLogo(KIT_A, "light", upload(other))).toEqual({
      error: "This upload doesn't belong to your workspace.",
    });
    expect(
      await saveKitLogo(KIT_A, "light", upload(LOGO.replace("/logos/", "/products/"))),
    ).toMatchObject({ error: expect.any(String) });
    expect(state.writes).toEqual([]);
  });

  it("refuses unknown logo types and other workspaces' kits", async () => {
    expect(await saveKitLogo(KIT_A, "neon" as "light", upload())).toEqual({
      error: "Unknown logo type.",
    });
    expect(await saveKitLogo(KIT_OTHER, "light", upload())).toMatchObject({
      error: expect.stringContaining("doesn't exist"),
    });
  });

  it("refuses an upload that never arrived, or storage that is down", async () => {
    state.stored = null;
    expect(await saveKitLogo(KIT_A, "light", upload())).toEqual({
      error: "The upload didn't arrive. Please try again.",
    });
    state.stored = "down";
    expect(await saveKitLogo(KIT_A, "light", upload())).toEqual({
      error: "File storage isn't available right now. Please try again later.",
    });
    expect(state.writes).toEqual([]);
  });

  it("deletes a stored file that breaks the rules (e.g. bigger than signed)", async () => {
    state.stored = { size: 9 * 1024 * 1024, contentType: "image/png" };
    expect(await saveKitLogo(KIT_A, "light", upload())).toEqual({
      error: "Logo must be 2 MB or smaller (this one is 9 MB).",
    });
    expect(state.deleted).toEqual([LOGO]);
    expect(state.writes).toEqual([]);
  });
});

describe("removeKitLogo", () => {
  it("clears the logo and deletes its file", async () => {
    expect(await removeKitLogo(KIT_A, "light")).toBeUndefined();
    expect(kitById(KIT_A)).toMatchObject({ logo_key: null });
    expect(state.deleted).toEqual([OLD]);
  });
});

describe("setDefaultBrandKit", () => {
  it("switches the default with the database function", async () => {
    expect(await setDefaultBrandKit(KIT_B)).toBeUndefined();
    expect(state.rpc).toEqual([["set_default_brand_kit", { p_kit_id: KIT_B }]]);
    expect(await setDefaultBrandKit(KIT_OTHER)).toMatchObject({ error: expect.any(String) });
    expect(state.rpc).toHaveLength(1);
  });
});

describe("deleteBrandKit", () => {
  it("deletes the kit and its logos, and hands the default to the oldest other kit", async () => {
    await expect(deleteBrandKit(KIT_A)).rejects.toMatchObject({ url: "/app/brand-kit" });
    expect(kitById(KIT_A)).toBeUndefined();
    expect(state.deleted).toEqual([OLD]);
    expect(state.rpc).toEqual([["set_default_brand_kit", { p_kit_id: KIT_B }]]);
  });

  it("leaves the default alone when another kit is deleted", async () => {
    await expect(deleteBrandKit(KIT_B)).rejects.toMatchObject({ url: "/app/brand-kit" });
    expect(state.rpc).toEqual([]);
  });

  it("can't delete another workspace's kit", async () => {
    expect(await deleteBrandKit(KIT_OTHER)).toMatchObject({ error: expect.any(String) });
    expect(kitById(KIT_OTHER)).toBeDefined();
  });
});
