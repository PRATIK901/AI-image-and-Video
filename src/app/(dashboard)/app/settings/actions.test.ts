import { beforeEach, describe, expect, it, vi } from "vitest";

// saveEmailPreferences with the user's Supabase client replaced (RLS is tested in SQL).
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  user: { id: "user-1" } as { id: string } | null,
  hasRow: false,
  calls: [] as [string, unknown][],
}));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({
      update: (values: unknown) => ({
        eq: () => ({
          select: async () => (
            state.calls.push(["update", values]),
            { data: state.hasRow ? [{ user_id: "user-1" }] : [], error: null }
          ),
        }),
      }),
      insert: async (values: unknown) => (state.calls.push(["insert", values]), { error: null }),
    }),
  }),
}));

const { saveEmailPreferences } = await import("./actions");
const choice = { ad_updates: true, credit_alerts: false, monthly_summary: true };

beforeEach(() => {
  state.user = { id: "user-1" };
  state.hasRow = false;
  state.calls = [];
});

describe("saveEmailPreferences", () => {
  it("adds the row the first time, then updates it", async () => {
    expect(await saveEmailPreferences(choice)).toEqual({ ok: "Email preferences saved." });
    expect(state.calls).toEqual([
      ["update", choice],
      ["insert", { user_id: "user-1", ...choice }],
    ]);
    state.calls = [];
    state.hasRow = true;
    await saveEmailPreferences(choice);
    expect(state.calls).toEqual([["update", choice]]);
  });

  it("needs a signed-in person and a yes / no for each email", async () => {
    expect(
      await saveEmailPreferences({ ...choice, ad_updates: "yes" as unknown as boolean }),
    ).toHaveProperty("error");
    state.user = null;
    expect(await saveEmailPreferences(choice)).toEqual({ error: "Please sign in again." });
    expect(state.calls).toEqual([]);
  });
});
