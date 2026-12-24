import { beforeEach, describe, expect, it, vi } from "vitest";

// sendEvent / track with a fake PostHog and a fake database: consent, once keys, no key = off.

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({
  key: "phc_test" as string | undefined,
  consent: {} as Record<string, string | null>,
  onceKeys: new Set<string>(),
  sent: [] as Record<string, unknown>[],
  sendError: null as Error | null,
  later: [] as (() => Promise<unknown>)[],
}));

vi.mock("@/lib/env", () => ({
  publicEnv: {
    get NEXT_PUBLIC_POSTHOG_KEY() {
      return state.key;
    },
    NEXT_PUBLIC_POSTHOG_HOST: "https://eu.i.posthog.com",
  },
}));
vi.mock("next/server", () => ({
  after: (task: () => Promise<unknown>) => void state.later.push(task),
}));
vi.mock("posthog-node", () => ({
  PostHog: class {
    async captureImmediate(message: Record<string, unknown>) {
      if (state.sendError) throw state.sendError;
      state.sent.push(message);
    }
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      let id = "";
      const query = {
        select: () => query,
        eq: (_column: string, value: string) => ((id = value), query),
        maybeSingle: async () => ({
          data: id in state.consent ? { analytics_consent: state.consent[id] } : null,
          error: null,
        }),
        insert: async ({ key }: { key: string }) => {
          if (table !== "analytics_once") throw new Error(`unexpected insert into ${table}`);
          if (state.onceKeys.has(key)) return { error: { code: "23505", message: "duplicate" } };
          state.onceKeys.add(key);
          return { error: null };
        },
      };
      return query;
    },
  }),
}));

const { sendEvent, track } = await import("./analytics");

const share = (userId: string, once?: string) =>
  ({ event: "share", userId, properties: {}, once }) as const;

beforeEach(() => {
  state.key = "phc_test";
  state.consent = { yes: "granted", no: "denied", unanswered: null };
  state.onceKeys = new Set();
  state.sent = [];
  state.sendError = null;
  state.later = [];
});

describe("sendEvent", () => {
  it("sends only for people who accepted analytics, as their user id", async () => {
    await sendEvent(share("yes"));
    await sendEvent(share("no"));
    await sendEvent(share("unanswered"));
    await sendEvent(share("unknown-user"));
    expect(state.sent).toEqual([
      { distinctId: "yes", event: "share", properties: { source: "server" } },
    ]);
  });

  it("sends a `once` event a single time", async () => {
    await sendEvent(share("yes", "ad_ready:ad-1"));
    await sendEvent(share("yes", "ad_ready:ad-1"));
    await sendEvent(share("yes", "ad_ready:ad-2"));
    expect(state.sent).toHaveLength(2);
  });

  it("doesn't use up a `once` key for someone who said no", async () => {
    await sendEvent(share("no", "k"));
    expect(state.onceKeys.size).toBe(0);
  });

  it("does nothing without a PostHog key", async () => {
    state.key = undefined;
    await sendEvent(share("yes"));
    expect(state.sent).toEqual([]);
  });
});

describe("track", () => {
  it("waits for after the response and never throws", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    state.sendError = new Error("PostHog is down");
    await track(share("yes"));
    expect(state.later).toHaveLength(1);
    await expect(state.later[0]!()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith("Analytics event share not sent:", "PostHog is down");
    warn.mockRestore();
  });
});
