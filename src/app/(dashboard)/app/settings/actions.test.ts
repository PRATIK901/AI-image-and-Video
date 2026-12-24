import { beforeEach, describe, expect, it, vi } from "vitest";

// saveEmailPreferences with the user's Supabase client replaced (RLS is tested in SQL).
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  user: { id: "user-1", email: "Asha@Brand.in" } as { id: string; email: string } | null,
  deleted: [] as string[],
  signedOut: 0,
  deleteError: null as Error | null,
  hasRow: false,
  calls: [] as [string, unknown][],
}));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/server/admin", () => ({
  isAdminEmail: (email: string) => email === "owner@yourbrand.in",
}));
vi.mock("@/server/account-deletion", () => {
  class AccountDeletionError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    AccountDeletionError,
    deleteAccount: async (id: string) => {
      if (state.deleteError) throw state.deleteError;
      state.deleted.push(id);
      return { workspacesDeleted: 1, workspacesClosed: 0 };
    },
  };
});
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { signOut: async () => ((state.signedOut += 1), { error: null }) },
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

const { deleteMyAccount, saveEmailPreferences } = await import("./actions");
const { AccountDeletionError } = await import("@/server/account-deletion");
const choice = { ad_updates: true, credit_alerts: false, monthly_summary: true };

beforeEach(() => {
  state.user = { id: "user-1", email: "Asha@Brand.in" };
  state.deleted = [];
  state.signedOut = 0;
  state.deleteError = null;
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

describe("deleteMyAccount", () => {
  it("needs this account's exact email (case aside), then deletes, signs out and opens the goodbye page", async () => {
    expect(await deleteMyAccount({ confirmEmail: "asha+x@brand.in" })).toEqual({
      error: "That isn't the email of this account.",
    });
    expect(await deleteMyAccount({ confirmEmail: "" })).toHaveProperty("error");
    expect(state.deleted).toEqual([]);

    expect(await deleteMyAccount({ confirmEmail: " asha@brand.IN " })).toEqual({
      href: "/account-deleted",
    });
    expect(state.deleted).toEqual(["user-1"]);
    expect(state.signedOut).toBe(1);
  });

  it("shows the database's reason (e.g. something is still being made) and keeps the session", async () => {
    state.deleteError = new AccountDeletionError("BUSY", "Something is still being made.");
    expect(await deleteMyAccount({ confirmEmail: "asha@brand.in" })).toEqual({
      error: "Something is still being made.",
    });
    expect(state.signedOut).toBe(0);
  });

  it("refuses admins and signed-out people", async () => {
    state.user = { id: "admin-1", email: "owner@yourbrand.in" };
    expect(await deleteMyAccount({ confirmEmail: "owner@yourbrand.in" })).toEqual({
      error: expect.stringContaining("ADMIN_EMAILS"),
    });
    state.user = null;
    expect(await deleteMyAccount({ confirmEmail: "x@y.z" })).toEqual({
      error: "Please sign in again.",
    });
    expect(state.deleted).toEqual([]);
  });
});
