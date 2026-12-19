import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => state.user }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const { AdminError, adminEmails, adminProblem, isAdminEmail, requireAdmin } =
  await import("./admin");

beforeEach(() => {
  vi.stubEnv("ADMIN_EMAIL", "Owner@Example.com");
  vi.stubEnv("ADMIN_EMAILS", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("isAdminEmail", () => {
  it("matches ADMIN_EMAIL, ignoring case and spaces", () => {
    expect(isAdminEmail("owner@example.com")).toBe(true);
    expect(isAdminEmail(" OWNER@example.COM ")).toBe(true);
    expect(isAdminEmail("someone@example.com")).toBe(false);
    expect(isAdminEmail("")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
  });

  it("is never true while ADMIN_EMAIL is missing", () => {
    vi.stubEnv("ADMIN_EMAIL", "");
    expect(isAdminEmail("owner@example.com")).toBe(false);
    expect(isAdminEmail("")).toBe(false);
  });
});

describe("requireAdmin", () => {
  it("lets only the admin in (404 for others)", async () => {
    state.user = null;
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
    state.user = { id: "u", email: "someone@example.com" };
    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
    state.user = { id: "a", email: "owner@example.com" };
    await expect(requireAdmin()).resolves.toEqual({ id: "a", email: "owner@example.com" });
  });
});

describe("ADMIN_EMAILS", () => {
  it("lets in everyone listed (and only them), ignoring case and spaces", () => {
    vi.stubEnv("ADMIN_EMAILS", " Partner@Example.com, ops@example.com ,");
    expect(adminEmails()).toEqual(["partner@example.com", "ops@example.com"]);
    expect(isAdminEmail("OPS@example.com")).toBe(true);
    expect(isAdminEmail("partner@example.com")).toBe(true);
    // the list replaces ADMIN_EMAIL (that stays the reports inbox)
    expect(isAdminEmail("owner@example.com")).toBe(false);
  });

  it("falls back to ADMIN_EMAIL when empty or broken", () => {
    expect(adminEmails()).toEqual(["owner@example.com"]);
    vi.stubEnv("ADMIN_EMAILS", "ops@example.com, not-an-email");
    expect(adminEmails()).toEqual(["owner@example.com"]);
    vi.stubEnv("ADMIN_EMAIL", "");
    expect(adminEmails()).toEqual([]);
  });
});

describe("adminProblem", () => {
  it("shows refusals as they are and hides other errors", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(adminProblem(new AdminError("Pick a reason."), "x")).toEqual({
      error: "Pick a reason.",
    });
    expect(adminProblem(new Error("db down"), "x")).toEqual({
      error: "That didn't work. Please try again.",
    });
    expect(adminProblem(new Error("Done, but the audit log row wasn't saved: x"), "x")).toEqual({
      error: "Done, but the audit log row wasn't saved: x",
    });
  });
});
