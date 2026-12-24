import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The admin panel's actions (users, jobs, models, reports) with the real admin check
// (ADMIN_EMAILS) and the server code replaced by stand-ins that record their calls.
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  calls: [] as [string, unknown][],
  failure: null as Error | null,
  profileEmail: "asha@brand.in" as string | null,
}));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => state.user }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
const record =
  (name: string, result: unknown = {}) =>
  async (...args: unknown[]) => {
    state.calls.push([name, args.length === 1 ? args[0] : args]);
    if (state.failure) throw state.failure;
    return result;
  };
vi.mock("@/server/admin-audit", () => ({ logAdminAction: record("audit") }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({
        data: state.profileEmail === null ? null : { email: state.profileEmail },
        error: null,
      }),
    };
    return { from: () => query };
  },
}));
vi.mock("@/server/account-deletion", () => ({
  AccountDeletionError: class extends Error {},
  deleteAccount: record("deleteAccount", { workspacesDeleted: 1, workspacesClosed: 1 }),
}));
vi.mock("@/server/admin-users", () => ({
  suspendUser: record("suspend", { email: "spam@example.com" }),
  unsuspendUser: record("unsuspend", { email: "spam@example.com" }),
}));
const JOB = { id: "j", status: "failed", workspace_id: "ws-1", ad_variant_id: "v-1" };
vi.mock("@/server/admin-jobs", () => ({
  recheckJob: record("recheck", { job: JOB, result: "finished" }),
  stopJob: record("stop", { job: JOB }),
  retryJob: record("retry", { job: JOB, retried: 2 }),
  refundJob: record("refund", { refunded: 200, balance: 950 }),
}));
vi.mock("@/server/admin-models", () => ({
  updateModel: record("model", {
    id: "m",
    slug: "flashtalk",
    before: { credits: 200 },
    after: { credits: 250 },
  }),
  updateTierPreset: record("preset", { before: { broll_clips: 2 }, after: { broll_clips: 3 } }),
}));
vi.mock("@/server/admin-reports", () => ({
  updateReport: record("report", { id: "r", workspace_id: "ws-1", status: "resolved" }),
  stopSharingReportedAd: record("unshare", {
    shareId: "share",
    project: { id: "p-1", workspace_id: "ws-1" },
  }),
}));

const { AdminError } = await import("@/server/admin");
const users = await import("./users/actions");
const jobs = await import("./jobs/actions");
const models = await import("./models/actions");
const reports = await import("./reports/actions");

const ADMIN = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "ops@example.com" };
const USER = "11111111-1111-4111-8111-111111111111";
const ID = "22222222-2222-4222-8222-222222222222";
const UUID3 = "33333333-3333-4333-8333-333333333333";
const audits = () => state.calls.filter(([name]) => name === "audit").map(([, entry]) => entry);

beforeEach(() => {
  vi.stubEnv("ADMIN_EMAILS", "owner@example.com,ops@example.com");
  vi.stubEnv("ADMIN_EMAIL", "owner@example.com");
  state.user = ADMIN;
  state.calls = [];
  state.failure = null;
  state.profileEmail = "asha@brand.in";
});
afterEach(() => vi.unstubAllEnvs());

describe("admin actions", () => {
  it("refuse everyone not in ADMIN_EMAILS, before doing anything", async () => {
    state.user = { id: USER, email: "someone@example.com" };
    const attempts = [
      users.adminSuspendUser({ userId: ID, reason: "Spam or abuse of the free trial" }),
      users.adminUnsuspendUser(ID),
      users.adminDeleteAccount({ userId: ID, confirmEmail: "asha@brand.in" }),
      jobs.adminRecheckJob(ID),
      jobs.adminStopJob(ID),
      jobs.adminRetryJob(ID),
      jobs.adminRefundJob({ jobId: ID, note: "Blurry" }),
      models.adminUpdateModel({
        modelId: ID,
        enabled: true,
        credits: 1,
        cost_usd_per_unit: 1,
        sort_order: 0,
        badge: "",
      }),
      reports.adminStopSharing(ID),
    ];
    for (const attempt of attempts) await expect(attempt).rejects.toThrow("NOT_FOUND");
    state.user = null;
    await expect(users.adminUnsuspendUser(ID)).rejects.toThrow("NOT_FOUND");
    expect(state.calls).toEqual([]);
  });

  it("suspend with a listed reason, never yourself, and log who did it", async () => {
    expect(await users.adminSuspendUser({ userId: ID, reason: "Made up" as never })).toEqual({
      error: "Pick a reason.",
    });
    expect(
      await users.adminSuspendUser({ userId: ADMIN.id, reason: "Payment fraud or chargeback" }),
    ).toEqual({ error: "You can't suspend yourself." });
    expect(state.calls).toEqual([]);

    const result = await users.adminSuspendUser({
      userId: ID,
      reason: "Payment fraud or chargeback",
      note: "  chargeback on UTR 1  ",
    });
    expect(result).toHaveProperty("ok");
    expect(state.calls[0]).toEqual(["suspend", [ID, "Payment fraud or chargeback"]]);
    expect(audits()).toEqual([
      {
        actorId: ADMIN.id,
        action: "admin.user_suspended",
        target: { table: "profiles", id: ID },
        details: {
          email: "spam@example.com",
          reason: "Payment fraud or chargeback",
          note: "chargeback on UTR 1",
        },
      },
    ]);
  });

  it("show the server's refusals and don't log what didn't happen", async () => {
    state.failure = new AdminError(
      "Admins can't be suspended. Take them out of ADMIN_EMAILS first.",
    );
    expect(await users.adminUnsuspendUser(ID)).toEqual({
      error: "Admins can't be suspended. Take them out of ADMIN_EMAILS first.",
    });
    expect(audits()).toEqual([]);
  });

  it("fix jobs and log each fix (refunds are logged by the database)", async () => {
    expect(await jobs.adminRecheckJob("nope")).toEqual({ error: "Pick a job." });
    expect(await jobs.adminRecheckJob(ID)).toHaveProperty("ok");
    expect(await jobs.adminStopJob(ID)).toHaveProperty("ok");
    expect(await jobs.adminRetryJob(ID)).toHaveProperty("ok");
    expect(audits().map((entry) => (entry as { action: string }).action)).toEqual([
      "admin.job_rechecked",
      "admin.job_stopped",
      "admin.job_retried",
    ]);
    expect(audits()[0]).toMatchObject({ workspaceId: "ws-1", target: { table: "jobs", id: ID } });

    expect(await jobs.adminRefundJob({ jobId: ID, note: " x " })).toEqual({
      error: "Say why (the customer sees this note).",
    });
    expect(await jobs.adminRefundJob({ jobId: ID, note: "Blurry presenter" })).toEqual({
      ok: "200 credits given back. New balance: 950.",
    });
    expect(state.calls.at(-1)).toEqual(["refund", [ID, ADMIN.id, "Blurry presenter"]]);
    expect(audits()).toHaveLength(3);
  });

  it("save a model from the form's strings and log before and after", async () => {
    expect(
      await models.adminUpdateModel({
        modelId: ID,
        enabled: true,
        credits: "-5",
        cost_usd_per_unit: "0.02",
        sort_order: "1",
        badge: "",
      }),
    ).toEqual({ error: "Credits can't be negative." });

    expect(
      await models.adminUpdateModel({
        modelId: ID,
        enabled: false,
        credits: "250",
        cost_usd_per_unit: "0.025",
        sort_order: "3",
        badge: "  ",
      }),
    ).toEqual({ ok: "flashtalk saved." });
    expect(state.calls[0]).toEqual([
      "model",
      [ID, { enabled: false, credits: 250, cost_usd_per_unit: 0.025, sort_order: 3, badge: null }],
    ]);
    expect(audits()[0]).toEqual({
      actorId: ADMIN.id,
      action: "admin.model_updated",
      target: { table: "models", id: ID },
      details: { slug: "flashtalk", before: { credits: 200 }, after: { credits: 250 } },
    });
  });

  it("save a tier preset and log it", async () => {
    expect(
      await models.adminUpdatePreset({
        tier: "hd",
        avatar_model_id: ID,
        voice_model_id: USER,
        broll_model_id: UUID3,
        broll_clips: "3",
        broll_clip_seconds: "5",
      }),
    ).toEqual({ ok: "The hd preset is saved. New ads use it from now on." });
    expect(audits()[0]).toMatchObject({
      action: "admin.tier_preset_updated",
      target: { table: "ad_tier_presets", id: "hd" },
    });
    expect(
      await models.adminUpdatePreset({
        tier: "hd",
        avatar_model_id: ID,
        voice_model_id: USER,
        broll_model_id: UUID3,
        broll_clips: "9",
        broll_clip_seconds: "5",
      }),
    ).toHaveProperty("error");
  });

  it("close a report only with a note, and turn its link off", async () => {
    expect(
      await reports.adminUpdateReport({ reportId: ID, status: "resolved", note: " " }),
    ).toEqual({ error: "Write a short note on what you decided." });
    expect(
      await reports.adminUpdateReport({ reportId: ID, status: "reviewing", note: "" }),
    ).toEqual({ ok: "Report marked as being reviewed." });
    expect(
      await reports.adminUpdateReport({ reportId: ID, status: "resolved", note: "Health claim" }),
    ).toEqual({ ok: "Report resolved." });
    expect(state.calls.at(-2)).toEqual(["report", [ID, ADMIN.id, "resolved", "Health claim"]]);

    expect(await reports.adminStopSharing(ID)).toHaveProperty("ok");
    expect(audits().at(-1)).toEqual({
      actorId: ADMIN.id,
      action: "admin.share_stopped",
      workspaceId: "ws-1",
      target: { table: "ad_projects", id: "p-1" },
      details: { reportId: ID, shareId: "share" },
    });
  });

  it("delete an account on request: the person's exact email, never an admin or yourself", async () => {
    expect(await users.adminDeleteAccount({ userId: ID, confirmEmail: "wrong@brand.in" })).toEqual({
      error: "Type this person's email exactly to confirm.",
    });
    expect(await users.adminDeleteAccount({ userId: ADMIN.id, confirmEmail: ADMIN.email })).toEqual(
      {
        error: "Delete your own account from Settings instead.",
      },
    );
    state.profileEmail = "owner@example.com";
    expect(
      await users.adminDeleteAccount({ userId: ID, confirmEmail: "owner@example.com" }),
    ).toEqual({ error: "Admins can't be deleted. Take them out of ADMIN_EMAILS first." });
    expect(state.calls).toEqual([]);

    state.profileEmail = "asha@brand.in";
    expect(await users.adminDeleteAccount({ userId: ID, confirmEmail: "Asha@Brand.in" })).toEqual({
      ok: "Account deleted: 1 workspace(s) deleted, 1 closed (payments kept).",
    });
    // the admin is the actor; delete_account() writes the audit row itself
    expect(state.calls).toEqual([["deleteAccount", [ID, { actorId: ADMIN.id }]]]);
  });
});
