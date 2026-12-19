import { beforeEach, describe, expect, it, vi } from "vitest";

// requireOnboardedUser(): who may use the signed-in app.
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  claims: null as { sub: string; email: string } | null,
  profile: null as Record<string, unknown> | null,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: state.profile }),
      };
      return query;
    },
  }),
}));

const { requireOnboardedUser } = await import("./account");

const ready = { full_name: "A", onboarded_at: "2026-12-01", default_workspace_id: "w-1" };

beforeEach(() => {
  state.claims = { sub: "u-1", email: "a@example.com" };
  state.profile = { ...ready, suspended_at: null };
});

describe("requireOnboardedUser", () => {
  it("lets a finished, active account in", async () => {
    await expect(requireOnboardedUser()).resolves.toMatchObject({ workspaceId: "w-1" });
  });

  it("sends suspended people to the account-suspended page", async () => {
    state.profile = { ...ready, suspended_at: "2026-12-19T10:00:00Z" };
    await expect(requireOnboardedUser()).rejects.toThrow("REDIRECT /account-suspended");
  });

  it("signs in or onboards first", async () => {
    state.profile = { ...ready, onboarded_at: null, suspended_at: null };
    await expect(requireOnboardedUser()).rejects.toThrow("REDIRECT /onboarding");
    state.claims = null;
    await expect(requireOnboardedUser()).rejects.toThrow("REDIRECT /login");
  });
});
