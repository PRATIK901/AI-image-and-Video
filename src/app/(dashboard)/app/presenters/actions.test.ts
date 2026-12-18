import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins: the signed-in user and a tiny presenter_favorites table.
vi.mock("server-only", () => ({}));

const USER = "33333333-3333-4333-8333-333333333333";
const PRESENTER = "00000000-0000-4000-8000-0000000000f1";

const state = vi.hoisted(() => ({
  rows: [] as { user_id: string; presenter_id: string }[],
  failNext: null as { code: string; message: string } | null,
}));

vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ user: { id: "33333333-3333-4333-8333-333333333333" } }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({
      insert: async (row: { user_id: string; presenter_id: string }) => {
        if (state.failNext) return { error: state.failNext };
        if (state.rows.some((item) => item.presenter_id === row.presenter_id)) {
          return { error: { code: "23505", message: "duplicate key" } };
        }
        state.rows.push(row);
        return { error: null };
      },
      delete: () => {
        const filters: Record<string, string> = {};
        const query = {
          eq(column: string, value: string) {
            filters[column] = value;
            return query;
          },
          then(resolve: (value: { error: null | object }) => void) {
            if (state.failNext) return resolve({ error: state.failNext });
            state.rows = state.rows.filter(
              (row) =>
                !(row.user_id === filters.user_id && row.presenter_id === filters.presenter_id),
            );
            resolve({ error: null });
          },
        };
        return query;
      },
    }),
  }),
}));

const { setPresenterFavorite } = await import("./actions");

beforeEach(() => {
  state.rows = [];
  state.failNext = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("setPresenterFavorite", () => {
  it("adds a favourite for the signed-in user, and adding twice is fine", async () => {
    expect(await setPresenterFavorite(PRESENTER, true)).toEqual({ ok: true });
    expect(await setPresenterFavorite(PRESENTER, true)).toEqual({ ok: true });
    expect(state.rows).toEqual([{ user_id: USER, presenter_id: PRESENTER }]);
  });

  it("removes a favourite", async () => {
    state.rows = [{ user_id: USER, presenter_id: PRESENTER }];
    expect(await setPresenterFavorite(PRESENTER, false)).toEqual({ ok: true });
    expect(state.rows).toEqual([]);
  });

  it("refuses bad ids and reports database problems in plain words", async () => {
    expect(await setPresenterFavorite("meera", true)).toEqual({ error: "Unknown presenter." });
    state.failNext = { code: "42501", message: "row-level security" };
    expect(await setPresenterFavorite(PRESENTER, true)).toEqual({
      error: "Couldn't save your favourite. Please try again.",
    });
    expect(await setPresenterFavorite(PRESENTER, false)).toEqual({
      error: "Couldn't remove your favourite. Please try again.",
    });
  });
});
