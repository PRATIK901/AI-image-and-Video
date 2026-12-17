import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// /auth/callback: swaps the one-time code (Google or the email's sign-in link) for a session.
const state = vi.hoisted(() => ({ exchange: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { exchangeCodeForSession: state.exchange } }),
}));
vi.mock("@/server/account", () => ({
  afterSignInPath: async (_s: unknown, _id: string, next: string) => next,
}));

const { GET } = await import("./route");
const call = async (query: string) =>
  new URL(
    (await GET(new NextRequest(`https://app.example.com/auth/callback${query}`))).headers.get(
      "location",
    )!,
  );

beforeEach(() => {
  state.exchange = vi.fn(async () => ({ data: { user: { id: "u1" } }, error: null }));
});

describe("GET /auth/callback", () => {
  it("signs in with the email link's code and continues to `next`", async () => {
    const to = await call("?code=abc&next=%2Fapp%2Fads&via=email");
    expect(state.exchange).toHaveBeenCalledWith("abc");
    expect(to.pathname).toBe("/app/ads");
  });

  it("explains a broken email link (expired, used, other browser)", async () => {
    state.exchange = vi.fn(async () => ({ data: { user: null }, error: new Error("no verifier") }));
    const to = await call("?code=abc&next=%2Fapp&via=email");
    expect(to.pathname).toBe("/login");
    expect(to.searchParams.get("error")).toBe("link");
    expect(to.searchParams.get("next")).toBe("/app");
  });

  it("keeps the Google message for Google, and ignores outside `next` links", async () => {
    const to = await call("?via=google&next=%2F%2Fevil.com");
    expect(to.searchParams.get("error")).toBe("google");
    expect(to.searchParams.get("next")).not.toContain("evil");
  });
});
