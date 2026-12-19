import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => state.user }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const { isAdminEmail, requireAdmin } = await import("./admin");

beforeEach(() => vi.stubEnv("ADMIN_EMAIL", "Owner@Example.com"));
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
