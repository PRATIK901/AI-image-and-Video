import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const saved = vi.hoisted(() => [] as unknown[]);
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      upsert: async (row: unknown, options: unknown) => (
        saved.push([row, options]),
        { error: null }
      ),
    }),
  }),
}));

const { readUnsubscribeToken, unsubscribe, unsubscribeLinks, unsubscribeToken } =
  await import("./email-unsubscribe");

const USER = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.stubEnv("WEBHOOK_SECRET", "a".repeat(64));
});
afterEach(() => vi.unstubAllEnvs());

describe("unsubscribe tokens", () => {
  it("say who and which emails, and can't be changed", () => {
    const token = unsubscribeToken(USER, "monthly_summary");
    expect(readUnsubscribeToken(token)).toEqual({ userId: USER, category: "monthly_summary" });
    // another kind of email with the same signature
    expect(readUnsubscribeToken(token.replace("monthly_summary", "ad_updates"))).toBeNull();
    // someone else
    expect(readUnsubscribeToken(token.replace("1111-4111", "2222-4111"))).toBeNull();
    expect(readUnsubscribeToken(`${token}x`)).toBeNull();
    expect(readUnsubscribeToken("")).toBeNull();
    expect(readUnsubscribeToken(null)).toBeNull();
    expect(readUnsubscribeToken(`${USER}.account.abc`)).toBeNull();
  });

  it("builds the page link and the one-click link", () => {
    const links = unsubscribeLinks(USER, "credit_alerts");
    // full addresses on the app's own domain (NEXT_PUBLIC_APP_URL)
    expect(new URL(links.page).pathname).toBe("/email/unsubscribe");
    expect(new URL(links.oneClick).pathname).toBe("/api/email/unsubscribe");
    const token = new URL(links.page).searchParams.get("token");
    expect(readUnsubscribeToken(token)).toEqual({ userId: USER, category: "credit_alerts" });
  });

  it("switches only that kind of email off", async () => {
    expect(await unsubscribe(USER, "ad_updates")).toBe(true);
    expect(saved).toEqual([[{ user_id: USER, ad_updates: false }, { onConflict: "user_id" }]]);
  });
});
