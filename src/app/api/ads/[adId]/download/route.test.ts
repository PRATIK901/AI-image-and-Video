import { strToU8 } from "fflate";
import { beforeEach, describe, expect, it, vi } from "vitest";

// One video as a download: the user's own ads only (loadAdFiles reads through RLS).

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  claims: { sub: "user-1" } as object | null,
  ad: null as unknown,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
  }),
}));
vi.mock("@/server/ad-files", () => ({ loadAdFiles: async () => state.ad }));
vi.mock("@/lib/r2", () => ({
  getObject: async (key: string) => ({
    stream: new Blob([strToU8(key)]).stream(),
    size: key.length,
  }),
}));

const { GET } = await import("./route");
const AD = "00000000-0000-4000-8000-000000000789";
const VARIANT = "00000000-0000-4000-8000-000000000790";
const call = (query: string, id = AD) =>
  GET(new Request(`http://localhost/api/ads/${id}/download?${query}`), {
    params: Promise.resolve({ adId: id }),
  });

beforeEach(() => {
  state.claims = { sub: "user-1" };
  state.ad = {
    name: "Glow Serum",
    files: [
      { variantId: VARIANT, format: "4:5", name: "glow-serum_hook2_4x5.mp4", key: "r/v-4x5.mp4" },
    ],
  };
});

describe("GET /api/ads/<id>/download", () => {
  it("sends the video under its pack name", async () => {
    const response = await call(`variant=${VARIANT}&format=4:5`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="glow-serum_hook2_4x5.mp4"',
    );
    expect(response.headers.get("content-length")).toBe("11");
    expect(await response.text()).toBe("r/v-4x5.mp4");
  });

  it("refuses visitors, bad addresses and videos that aren't ready or aren't theirs", async () => {
    expect((await call(`variant=${VARIANT}&format=16:9`)).status).toBe(404);
    expect((await call(`variant=nope&format=4:5`)).status).toBe(404);
    expect((await call(`variant=${VARIANT}&format=9:16`)).status).toBe(404);
    state.ad = null;
    expect((await call(`variant=${VARIANT}&format=4:5`)).status).toBe(404);
    state.claims = null;
    expect((await call(`variant=${VARIANT}&format=4:5`)).status).toBe(401);
  });
});
