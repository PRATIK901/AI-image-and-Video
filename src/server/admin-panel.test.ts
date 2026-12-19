import { beforeEach, describe, expect, it, vi } from "vitest";

// The admin panel's server rules (src/server/admin-users.ts, admin-jobs.ts, admin-models.ts)
// against a small in-memory database.
vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  log: [] as unknown[][],
  rpcError: null as { message: string } | null,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from(table: string) {
      const filters: ((row: Row) => boolean)[] = [];
      let change: Row | null = null;
      const rows = () =>
        (fake.tables[table] ?? []).filter((row) => filters.every((test) => test(row)));
      const query = {
        select: () => query,
        order: () => query,
        limit: () => query,
        range: () => query,
        eq: (column: string, value: unknown) => (
          filters.push((row) => row[column] === value),
          query
        ),
        in: (column: string, values: unknown[]) => (
          filters.push((row) => values.includes(row[column])),
          query
        ),
        // "a.eq.1,b.eq.2": any of them
        or: (text: string) => {
          const tests = text.split(",").map((part) => {
            const [column, , value] = part.split(".");
            return (row: Row) => row[column!] === value;
          });
          filters.push((row) => tests.some((test) => test(row)));
          return query;
        },
        update: (values: Row) => ((change = values), query),
        // copies, like a real database answer
        maybeSingle: async () => ({ data: rows()[0] ? { ...rows()[0] } : null, error: null }),
        then: (resolve: (value: unknown) => void) => {
          if (change) {
            fake.log.push([table, "update", change]);
            for (const row of rows()) Object.assign(row, change);
          }
          resolve({ data: rows().map((row) => ({ ...row })), error: null });
        },
      };
      return query;
    },
    rpc: (name: string, args: unknown) => ({
      single: async () => {
        fake.log.push(["rpc", name, args]);
        return fake.rpcError
          ? { data: null, error: fake.rpcError }
          : { data: { refunded: 200, balance: 900 }, error: null };
      },
    }),
    auth: {
      admin: {
        updateUserById: async (id: string, attributes: unknown) => {
          fake.log.push(["auth", id, attributes]);
          return { error: null };
        },
      },
    },
  }),
}));
vi.mock("@/server/jobs", () => ({
  syncJob: async (id: string) => (fake.log.push(["sync", id]), { result: "still-running" }),
  failJob: async (id: string, error: string) => fake.log.push(["fail", id, error]),
}));
vi.mock("@/server/orchestrator", () => ({
  OrchestratorError: class extends Error {},
  advanceAfterJob: async (id: string) => fake.log.push(["advance", id]),
  retryVariant: async (workspaceId: string, variantId: string) => {
    fake.log.push(["retry", workspaceId, variantId]);
    return { retried: 1 };
  },
}));
vi.mock("@/server/account", () => ({ getCurrentUser: async () => null }));

const { suspendUser, unsuspendUser } = await import("./admin-users");
const { recheckJob, refundJob, retryJob, stopJob } = await import("./admin-jobs");
const { publishedCredits, updateModel, updateTierPreset } = await import("./admin-models");

beforeEach(() => {
  vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
  fake.log = [];
  fake.rpcError = null;
  fake.tables = {
    profiles: [
      { id: "u-1", email: "spam@example.com", suspended_at: null },
      { id: "u-admin", email: "Owner@Example.com", suspended_at: null },
    ],
    jobs: [
      { id: "j-run", status: "running", workspace_id: "w", ad_variant_id: "v", ad_project_id: "p" },
      { id: "j-fail", status: "failed", workspace_id: "w", ad_variant_id: "v", ad_project_id: "p" },
      {
        id: "j-img",
        status: "failed",
        workspace_id: "w",
        ad_variant_id: null,
        ad_project_id: null,
      },
    ],
    models: [
      { id: "m-avatar", slug: "flashtalk", type: "avatar", enabled: true, credits: 200 },
      { id: "m-voice", slug: "minimax", type: "voice", enabled: true, credits: 0 },
      { id: "m-video", slug: "kling", type: "video", enabled: true, credits: 0 },
      { id: "m-off", slug: "old-video", type: "video", enabled: false, credits: 0 },
      { id: "m-spare", slug: "spare", type: "avatar", enabled: true, credits: 400 },
    ],
    ad_tier_presets: [
      {
        tier: "standard",
        avatar_model_id: "m-avatar",
        voice_model_id: "m-voice",
        broll_model_id: "m-video",
        broll_clips: 2,
        broll_clip_seconds: 5,
      },
    ],
  };
});

describe("suspending people", () => {
  it("blocks the sign-in first, then marks the profile", async () => {
    await suspendUser("u-1", "Spam or abuse of the free trial");
    expect(fake.log[0]).toEqual(["auth", "u-1", { ban_duration: "876000h" }]);
    expect(fake.tables.profiles![0]).toMatchObject({
      suspended_reason: "Spam or abuse of the free trial",
    });
    expect(fake.tables.profiles![0]!.suspended_at).toEqual(expect.any(String));
    await expect(suspendUser("u-1", "x")).rejects.toThrow("already suspended");

    await unsuspendUser("u-1");
    expect(fake.log).toContainEqual(["auth", "u-1", { ban_duration: "none" }]);
    expect(fake.tables.profiles![0]).toMatchObject({ suspended_at: null, suspended_reason: null });
    await expect(unsuspendUser("u-1")).rejects.toThrow("isn't suspended");
  });

  it("never suspends an admin or someone who doesn't exist", async () => {
    await expect(suspendUser("u-admin", "x")).rejects.toThrow("Admins can't be suspended");
    await expect(suspendUser("nobody", "x")).rejects.toThrow("doesn't exist");
    expect(fake.log).toEqual([]);
  });
});

describe("fixing jobs", () => {
  it("asks again or stops only unfinished jobs, then moves their ad forward", async () => {
    await recheckJob("j-run");
    await stopJob("j-run");
    expect(fake.log).toEqual([
      ["sync", "j-run"],
      ["advance", "j-run"],
      ["fail", "j-run", "Stopped by an admin."],
      ["advance", "j-run"],
    ]);
    await expect(stopJob("j-fail")).rejects.toThrow("already ended");
    await expect(recheckJob("missing")).rejects.toThrow("doesn't exist");
  });

  it("retries failed ad jobs through the ad's Retry, never studio jobs", async () => {
    await expect(retryJob("j-run")).rejects.toThrow("Only failed jobs");
    await expect(retryJob("j-img")).rejects.toThrow("image-studio job");
    expect(await retryJob("j-fail")).toMatchObject({ retried: 1 });
    expect(fake.log).toEqual([["retry", "w", "v"]]);
  });

  it("refunds through the database function and explains its refusals", async () => {
    expect(await refundJob("j-x", "admin", "Blurry")).toEqual({ refunded: 200, balance: 900 });
    expect(fake.log[0]).toEqual([
      "rpc",
      "admin_refund_job",
      { p_job_id: "j-x", p_actor_id: "admin", p_note: "Blurry" },
    ]);
    fake.rpcError = { message: "ALREADY_REFUNDED" };
    await expect(refundJob("j-x", "admin", "Blurry")).rejects.toThrow("already given back");
    fake.rpcError = { message: "NOT_FINISHED" };
    await expect(refundJob("j-x", "admin", "Blurry")).rejects.toThrow("stop it instead");
  });
});

describe("models and tier presets", () => {
  it("knows the price our pricing pages show", () => {
    expect(publishedCredits({ type: "avatar", tier: "standard" })).toBe(200);
    expect(publishedCredits({ type: "avatar", tier: "premium" })).toBe(1000);
    expect(publishedCredits({ type: "lipsync", tier: null })).toBe(50);
    expect(publishedCredits({ type: "voice", tier: null })).toBeNull();
  });

  it("won't switch off a model a tier uses", async () => {
    const change = {
      enabled: false,
      credits: 0,
      cost_usd_per_unit: 0.06,
      sort_order: 0,
      badge: null,
    };
    await expect(updateModel("m-voice", change)).rejects.toThrow("standard tier uses this model");
    expect(await updateModel("m-spare", { ...change, credits: 400 })).toMatchObject({
      slug: "spare",
      before: { enabled: true, credits: 400 },
    });
    expect(fake.tables.models!.find((model) => model.id === "m-spare")!.enabled).toBe(false);
  });

  it("checks every preset slot holds an enabled model of the right type", async () => {
    const preset = {
      avatar_model_id: "m-spare",
      voice_model_id: "m-voice",
      broll_model_id: "m-video",
      broll_clips: 3,
      broll_clip_seconds: 5,
    };
    await expect(
      updateTierPreset("standard", { ...preset, avatar_model_id: "m-voice" }),
    ).rejects.toThrow("Pick a avatar model as the presenter");
    await expect(
      updateTierPreset("standard", { ...preset, broll_model_id: "m-off" }),
    ).rejects.toThrow("switched off");
    await expect(updateTierPreset("hd", preset)).rejects.toThrow("no preset yet");
    expect(await updateTierPreset("standard", preset)).toMatchObject({
      before: { avatar_model_id: "m-avatar", broll_clips: 2 },
      after: preset,
    });
  });
});
