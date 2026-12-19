import { beforeEach, describe, expect, it, vi } from "vitest";

// "Report this ad": the database function and the email are replaced by fakes.

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  rpc: [] as Record<string, unknown>[],
  rpcError: null as { message: string } | null,
  emails: [] as Record<string, string>[],
  emailFails: false,
}));
vi.mock("@/lib/env", () => ({
  publicEnv: { NEXT_PUBLIC_APP_URL: "https://app.example.com" },
  serverEnv: { WEBHOOK_SECRET: "w".repeat(64), ADMIN_EMAIL: "admin@example.com" },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    rpc: async (_name: string, args: Record<string, unknown>) => {
      fake.rpc.push(args);
      return fake.rpcError ? { data: null, error: fake.rpcError } : { data: "rep-1", error: null };
    },
  }),
}));
vi.mock("@/lib/email", async () => ({
  escapeHtml: (text: string) => text.replace(/</g, "&#60;"),
  sendEmail: async (message: Record<string, string>) => {
    if (fake.emailFails) throw new Error("resend down");
    fake.emails.push(message);
    return { id: "e-1" };
  },
}));

const { fileShareReport, hashIp, ReportError } = await import("./reports");
const SHARE = "abcdefghijklmnopqrstuv";
const report = {
  shareId: SHARE,
  variantId: null,
  reason: "misleading_claims" as const,
  details: "Says it <cures> acne",
  email: "viewer@example.com",
  ip: "203.0.113.7",
};

beforeEach(() => {
  fake.rpc = [];
  fake.rpcError = null;
  fake.emails = [];
  fake.emailFails = false;
});

describe("fileShareReport", () => {
  it("saves the report with a hashed IP and emails the admin", async () => {
    expect(await fileShareReport(report)).toEqual({ id: "rep-1" });
    expect(fake.rpc[0]).toMatchObject({
      p_share_id: SHARE,
      p_variant_id: null,
      p_reason: "misleading_claims",
      p_email: "viewer@example.com",
      p_ip_hash: hashIp("203.0.113.7"),
      p_content_url: `https://app.example.com/v/${SHARE}`,
    });
    expect(hashIp("203.0.113.7")).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(fake.rpc[0])).not.toContain("203.0.113.7");
    const [email] = fake.emails;
    expect(email).toMatchObject({ to: "admin@example.com" });
    expect(email!.subject).toContain("Misleading or false claims");
    expect(email!.text).toContain(`https://app.example.com/v/${SHARE}`);
    expect(email!.html).toContain("&#60;cures>");
  });

  it("keeps the report when the email fails", async () => {
    fake.emailFails = true;
    expect(await fileShareReport(report)).toEqual({ id: "rep-1" });
  });

  it("explains the database's refusals", async () => {
    fake.rpcError = { message: "TOO_MANY_REPORTS" };
    await expect(fileShareReport(report)).rejects.toMatchObject({ code: "TOO_MANY_REPORTS" });
    fake.rpcError = { message: "AD_NOT_FOUND" };
    await expect(fileShareReport(report)).rejects.toBeInstanceOf(ReportError);
  });
});
