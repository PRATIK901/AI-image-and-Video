import { beforeEach, describe, expect, it, vi } from "vitest";

// Finishing onboarding: the free trial goes once per person (hashes of the email and Google
// account) and a few times per IP a day — decided by complete_onboarding (faked here).

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  account: {
    email: "Priya.Shah+brand@gmail.com",
    identities: [{ provider: "google", id: "google-sub-1" }],
  } as { email: string; identities: { provider: string; id: string }[] },
  rpc: [] as Record<string, unknown>[],
  result: { workspace_id: "ws-1", trial_granted: true, trial_refusal: null as string | null },
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "user-agent": "Test" }) }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => ({ id: "user-1" }) }));
vi.mock("@/server/visitor", () => ({
  requestIp: async () => "203.0.113.7",
  keyedHash: (purpose: string, value: string) => `${purpose}(${value})`,
}));
const welcomes = vi.hoisted(() => [] as Record<string, unknown>[]);
const signupCodes = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("@/server/beta-links", () => ({
  applySignupCodes: async (input: Record<string, unknown>) => void signupCodes.push(input),
}));
vi.mock("@/server/notifications", () => ({
  sendWelcomeEmail: async (input: Record<string, unknown>) => void welcomes.push(input),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    auth: {
      admin: { getUserById: async () => ({ data: { user: fake.account }, error: null }) },
    },
    rpc: async (_name: string, args: Record<string, unknown>) => {
      fake.rpc.push(args);
      return { data: [fake.result], error: null };
    },
  }),
}));

const { completeOnboarding } = await import("./actions");
const input = {
  fullName: "Priya Shah",
  brandName: "Glow Labs",
  jobRole: "brand_owner" as const,
  country: "IN",
  category: "beauty_skincare" as const,
  acceptAiContent: true as const,
  acceptAcceptableUse: true as const,
};

beforeEach(() => {
  fake.account = {
    email: "Priya.Shah+brand@gmail.com",
    identities: [{ provider: "google", id: "google-sub-1" }],
  };
  fake.rpc = [];
  welcomes.length = 0;
  signupCodes.length = 0;
  fake.result = { workspace_id: "ws-1", trial_granted: true, trial_refusal: null };
});

describe("completeOnboarding", () => {
  it("sends hashes of the one-spelling email, the Google account and the IP", async () => {
    await expect(completeOnboarding(input, "/app")).rejects.toThrow("REDIRECT /app");
    expect(fake.rpc[0]).toMatchObject({
      p_email_hash: "trial-email(priyashah@gmail.com)",
      p_google_hash: "trial-google(google-sub-1)",
      p_ip_hash: "trial-ip(203.0.113.7)",
      p_max_trials_per_ip: 3,
      p_ip: "203.0.113.7",
    });
    expect(welcomes).toEqual([
      {
        userId: "user-1",
        fullName: "Priya Shah",
        workspaceId: "ws-1",
        workspaceName: "Glow Labs",
        trialGranted: true,
      },
    ]);
    // invite / referral codes from links are used once, with the new workspace
    expect(signupCodes).toEqual([{ userId: "user-1", workspaceId: "ws-1", trialGranted: true }]);
  });

  it("says so when the workspace starts without the free trial", async () => {
    fake.account.identities = [];
    fake.result = { workspace_id: "ws-1", trial_granted: false, trial_refusal: "already_used" };
    expect(await completeOnboarding(input, "/app?url=x")).toEqual({
      notice: expect.stringMatching(/free trial was already used/),
      next: "/app?url=x",
    });
    expect(fake.rpc[0]!.p_google_hash).toBeNull();
    expect(welcomes[0]).toMatchObject({ trialGranted: false }); // welcome without the free ads
    fake.result = { workspace_id: "ws-1", trial_granted: false, trial_refusal: "ip_limit" };
    expect(await completeOnboarding(input, "/app")).toMatchObject({
      notice: expect.stringMatching(/several free trials from this internet connection/),
    });
  });

  it("refuses accounts with a disposable email", async () => {
    fake.account.email = "bot@mailinator.com";
    expect(await completeOnboarding(input, "/app")).toEqual({
      error: expect.stringMatching(/disposable/),
    });
    expect(fake.rpc).toEqual([]);
    expect(welcomes).toEqual([]);
  });
});
