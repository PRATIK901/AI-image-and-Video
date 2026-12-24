import { beforeEach, describe, expect, it, vi } from "vitest";
import { lowCreditThreshold } from "@config/billing";
import { getPlan } from "@config/pricing";

// When each email is queued and to whom, with the queue and the database replaced.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const state = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  rpc: {} as Record<string, unknown>,
  queued: [] as Record<string, unknown>[],
  tracked: [] as Record<string, unknown>[],
}));

vi.mock("@/server/email-queue", () => ({
  queueEmail: async (input: Record<string, unknown>) => (state.queued.push(input), "queued"),
}));
vi.mock("@/server/analytics", () => ({
  track: async (input: Record<string, unknown>) => void state.tracked.push(input),
}));
vi.mock("@/lib/r2", () => ({ getPublicUrl: (key: string) => `https://cdn.test/${key}` }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      const rows = () =>
        (state.tables[table] ?? []).filter((row) => filters.every((keep) => keep(row)));
      const query = {
        select: () => query,
        order: () => query,
        limit: () => query,
        gt: () => query,
        or: () => query,
        eq: (key: string, value: unknown) => (filters.push((row) => row[key] === value), query),
        in: (key: string, values: unknown[]) => (
          filters.push((row) => values.includes(row[key])),
          query
        ),
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        then: (resolve: (value: unknown) => void) => resolve({ data: rows(), error: null }),
      };
      return query;
    },
    rpc: async (name: string) => ({ data: state.rpc[name] ?? [], error: null }),
  }),
}));

const { notifyAdFinished, notifyLowCredits, notifyPlanActivated, queueMonthlySummaries } =
  await import("./notifications");

const WS = "11111111-1111-4111-8111-111111111111";
const AD = "00000000-0000-4000-8000-000000000051";
const variant = (id: string, status: string, extra: Row = {}): Row => ({
  id,
  kind: "original",
  status,
  formats: ["9:16"],
  thumbnail_key: null,
  created_at: `2026-12-19T10:00:0${id.slice(-1)}Z`,
  ...extra,
});
const setAd = (variants: Row[], createdBy: string | null = "creator") => {
  state.tables.ad_projects = [
    {
      id: AD,
      name: "Serum ad",
      workspace_id: WS,
      created_by: createdBy,
      settings: { tier: "hd" },
      products: { name: "Vitamin C Serum" },
      ad_variants: variants,
    },
  ];
};

beforeEach(() => {
  state.queued = [];
  state.tracked = [];
  state.rpc = {};
  state.tables = {
    workspaces: [{ id: WS, name: "Glow Labs" }],
    workspace_members: [
      { workspace_id: WS, user_id: "owner-1", role: "owner" },
      { workspace_id: WS, user_id: "member-1", role: "member" },
    ],
    jobs: [],
    credit_ledger: [],
    subscriptions: [],
  };
});

describe("notifyLowCredits", () => {
  it("emails the owners only when this hold crossed the line", async () => {
    await notifyLowCredits({ workspaceId: WS, balance: lowCreditThreshold - 50, spent: 200 });
    expect(state.queued).toEqual([
      expect.objectContaining({
        template: "low-credits",
        userId: "owner-1",
        key: expect.stringMatching(new RegExp(`^low-credits:${WS}:\\d+:owner-1$`)),
        props: { workspaceName: "Glow Labs", balance: lowCreditThreshold - 50 },
      }),
    ]);
  });

  it("stays quiet above the line, or when it was already below", async () => {
    await notifyLowCredits({ workspaceId: WS, balance: lowCreditThreshold, spent: 200 });
    await notifyLowCredits({ workspaceId: WS, balance: 20, spent: 50 }); // was 70 already
    expect(state.queued).toEqual([]);
  });
});

describe("notifyAdFinished", () => {
  it("waits while any version is still being made", async () => {
    setAd([variant("v1", "ready"), variant("v2", "rendering")]);
    await notifyAdFinished(AD);
    expect(state.queued).toEqual([]);
  });

  it("sends 'ready' with the main poster and every format, to the ad's maker", async () => {
    setAd([
      variant("v1", "ready", { thumbnail_key: "poster.jpg", formats: ["9:16", "4:5"] }),
      variant("v2", "ready", { kind: "hook", formats: ["9:16", "1:1"] }),
    ]);
    await notifyAdFinished(AD);
    expect(state.queued).toEqual([
      expect.objectContaining({
        template: "ad-ready",
        userId: "creator",
        props: {
          adId: AD,
          adName: "Serum ad",
          productName: "Vitamin C Serum",
          readyCount: 2,
          formats: ["9:16", "4:5", "1:1"],
          thumbnailUrl: "https://cdn.test/poster.jpg",
        },
      }),
    ]);
  });

  it("tracks ad_ready with the wait since Generate, or since more hooks were ordered", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-19T10:05:00Z") });
    try {
      setAd([variant("v1", "ready")]);
      state.tables.jobs = [
        { id: "j1", ad_project_id: AD, step: "body:voice", created_at: "2026-12-19T10:00:00Z" },
      ];
      await notifyAdFinished(AD);
      // a hook added an hour later, ready 2 minutes after it was ordered
      vi.setSystemTime(new Date("2026-12-19T11:02:00Z"));
      setAd([
        variant("v1", "ready"),
        variant("v2", "ready", { kind: "hook", created_at: "2026-12-19T11:00:00Z" }),
      ]);
      await notifyAdFinished(AD);
    } finally {
      vi.useRealTimers();
    }
    expect(state.tracked).toEqual([
      expect.objectContaining({
        event: "ad_ready",
        userId: "creator",
        properties: { render_seconds: 300, order: "first", versions: 1, formats: 1, tier: "hd" },
      }),
      expect.objectContaining({
        properties: { render_seconds: 120, order: "more", versions: 2, formats: 1, tier: "hd" },
      }),
    ]);
    expect(state.tracked[0]!.once).not.toBe(state.tracked[1]!.once);
  });

  it("uses the same key for the same result (repeats and caption re-renders send nothing new)", async () => {
    setAd([variant("v1", "ready")]);
    await notifyAdFinished(AD);
    await notifyAdFinished(AD);
    expect(state.queued[0]!.key).toBe(state.queued[1]!.key);
    setAd([variant("v1", "ready"), variant("v2", "ready", { kind: "hook" })]);
    await notifyAdFinished(AD); // a new variation finished → a new email
    expect(state.queued[2]!.key).not.toBe(state.queued[0]!.key);
  });

  it("sends 'needs a retry' with the credits refunded for what failed now", async () => {
    setAd([variant("v1", "failed"), variant("v2", "ready", { kind: "hook" })], null);
    state.tables.jobs = [
      { id: "j-old", step: "hook:v1:voice", status: "failed", created_at: "1" },
      {
        id: "j-new",
        step: "hook:v1:voice",
        status: "failed",
        created_at: "2",
        error: "Upload failed for someone@example.com",
        models: { slug: "flashtalk" },
      },
      { id: "j-ok", step: "body:voice", status: "succeeded", created_at: "3" },
    ].map((job) => ({ ...job, ad_project_id: AD }));
    state.tables.credit_ledger = [
      { job_id: "j-old", type: "refund", amount: 50 },
      { job_id: "j-new", type: "refund", amount: 50 },
      { job_id: "j-ok", type: "reserve", amount: -100 },
    ];
    await notifyAdFinished(AD);
    expect(state.queued).toEqual([
      expect.objectContaining({
        template: "ad-failed",
        userId: "owner-1", // no maker saved: the owners
        props: { adId: AD, adName: "Serum ad", failedCount: 1, readyCount: 1, creditsRefunded: 50 },
      }),
    ]);
    // analytics: the failed step's model and its error, without personal data
    expect(state.tracked).toEqual([
      {
        event: "ad_failed",
        userId: "owner-1",
        once: expect.stringMatching(/^ad_failed:ad:/),
        properties: {
          model: "flashtalk",
          reason: "Upload failed for [Filtered]",
          failed_versions: 1,
          ready_versions: 1,
        },
      },
    ]);
  });

  it("names the render when no AI step failed", async () => {
    setAd([variant("v1", "failed")]);
    state.tables.jobs = [];
    state.tables.render_tasks = [
      { ad_project_id: AD, kind: "render", status: "failed", error: "ffmpeg exited with 1" },
    ];
    await notifyAdFinished(AD);
    expect(state.tracked[0]).toMatchObject({
      event: "ad_failed",
      properties: { model: "render", reason: "ffmpeg exited with 1" },
    });
  });
});

describe("notifyPlanActivated", () => {
  it("emails the owners with the plan's credits and the paid-until date", async () => {
    await notifyPlanActivated({
      workspaceId: WS,
      paymentId: "pay-1",
      planId: "growth",
      periodEnd: new Date("2027-01-19T10:00:00Z"),
      amountMinor: 499900,
      currency: "INR",
      reference: " UTR-1 ",
    });
    expect(state.queued).toEqual([
      expect.objectContaining({
        template: "plan-activated",
        key: "plan-activated:pay-1:owner-1",
        props: {
          workspaceName: "Glow Labs",
          planName: getPlan("growth").name,
          credits: getPlan("growth").credits,
          periodEnd: "2027-01-19T10:00:00.000Z",
          amountMinor: 499900,
          currency: "INR",
          reference: "UTR-1",
        },
      }),
    ]);
  });
});

describe("queueMonthlySummaries", () => {
  const usage = [
    {
      workspace_id: WS,
      ads_ready: 4,
      images_ready: 2,
      credits_used: 900,
      credits_added: 0,
      balance: 1100,
    },
  ];

  it("does nothing after the first days of the month", async () => {
    state.rpc.email_monthly_usage = usage;
    expect(await queueMonthlySummaries(new Date("2026-12-19T03:30:00Z"))).toEqual({
      workspaces: 0,
      queued: 0,
    });
  });

  it("queues last month's summary for each owner, for the cron to send", async () => {
    state.rpc.email_monthly_usage = usage;
    expect(await queueMonthlySummaries(new Date("2027-01-01T03:30:00Z"))).toEqual({
      workspaces: 1,
      queued: 1,
    });
    expect(state.queued[0]).toMatchObject({
      template: "monthly-summary",
      key: `monthly-summary:${WS}:2026-12:owner-1`,
      deliver: "later",
      props: {
        workspaceName: "Glow Labs",
        month: "December 2026",
        adsReady: 4,
        imagesReady: 2,
        creditsUsed: 900,
        balance: 1100,
        planName: null,
        nextExpiry: null,
      },
    });
  });
});
