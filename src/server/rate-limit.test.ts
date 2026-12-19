import { beforeEach, describe, expect, it, vi } from "vitest";

// Rate limits with the Upstash library, Redis, the database and the visitor's IP replaced.

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  redis: null as object | null,
  ip: "203.0.113.7" as string | null,
  plan: null as string | null,
  trialOnly: true,
  upstash: { calls: [] as { limit: number; key: string }[], denyKeys: [] as string[], fail: false },
}));

vi.mock("@/lib/redis", () => ({ getRedis: () => fake.redis }));
vi.mock("@/server/visitor", () => ({ requestIp: async () => fake.ip }));
vi.mock("@/server/dashboard", () => ({
  getAppContext: async () => ({ user: { id: "user-1" }, workspace: { id: "ws-1" } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    const query = {
      select: () => query,
      eq: () => query,
      in: () => query,
      maybeSingle: async () => ({ data: fake.plan ? { plan_id: fake.plan } : null, error: null }),
    };
    return {
      from: () => query,
      rpc: async () => ({ data: fake.trialOnly, error: null }),
    };
  },
}));
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    static slidingWindow = (tokens: number, window: string) => ({ tokens, window });
    constructor(private options: { limiter: { tokens: number } }) {}
    async limit(key: string) {
      if (fake.upstash.fail) throw new Error("redis down");
      fake.upstash.calls.push({ limit: this.options.limiter.tokens, key });
      const denied = fake.upstash.denyKeys.some((part) => key.includes(part));
      return { success: !denied, reset: Date.now() + 90_000 };
    }
  }
  return { Ratelimit };
});

const { limitTier, signInSlowDown, slowDown, slowDownFor } = await import("./rate-limit");

beforeEach(() => {
  fake.redis = {};
  fake.ip = "203.0.113.7";
  fake.plan = null;
  fake.trialOnly = true;
  fake.upstash = { calls: [], denyKeys: [], fail: false };
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("limitTier", () => {
  it("is the live plan, else starter after paid credits, else trial", async () => {
    expect(await limitTier("ws-1")).toBe("trial");
    fake.trialOnly = false;
    expect(await limitTier("ws-1")).toBe("starter");
    fake.plan = "agency";
    expect(await limitTier("ws-1")).toBe("agency");
  });
});

describe("slowDown", () => {
  it("counts per user (limit by plan) and per IP, never with the raw IP", async () => {
    expect(await slowDown("generate", { userId: "user-1", workspaceId: "ws-1" })).toBeNull();
    fake.plan = "growth";
    await slowDown("generate", { userId: "user-1", workspaceId: "ws-1" });
    expect(fake.upstash.calls.map((call) => call.limit)).toEqual([10, 300, 80, 300]);
    expect(fake.upstash.calls[0]!.key).toBe("generate:user:user-1");
    expect(fake.upstash.calls[1]!.key).toMatch(/^generate:ip:[0-9a-f]{32}$/);
    expect(JSON.stringify(fake.upstash.calls)).not.toContain("203.0.113.7");
  });

  it("blocks with a friendly message when either is over", async () => {
    fake.upstash.denyKeys = [":ip:"];
    expect(await slowDown("script", { userId: "user-1", workspaceId: "ws-1" })).toEqual({
      message: expect.stringMatching(
        /^Slow down a little: you've written a lot of scripts.*about 2 minutes/,
      ),
      retryAfterSeconds: 90,
    });
    expect(await slowDownFor("script")).toMatch(/Slow down/);
  });

  it("skips the IP check without an IP, and lets people through when Redis fails", async () => {
    fake.ip = null;
    await slowDown("upload", { userId: "user-1", workspaceId: "ws-1" });
    expect(fake.upstash.calls).toHaveLength(1);
    fake.upstash.fail = true;
    expect(await slowDown("upload", { userId: "user-1", workspaceId: "ws-1" })).toBeNull();
  });

  it("counts in memory while Upstash isn't set up", async () => {
    fake.redis = null;
    for (let i = 0; i < 10; i++) {
      expect(await slowDown("import", { userId: "memory-user", workspaceId: "ws-1" })).toBeNull();
    }
    expect(await slowDown("import", { userId: "memory-user", workspaceId: "ws-1" })).toMatchObject({
      message: expect.stringMatching(/imported a lot of products/),
    });
    expect(fake.upstash.calls).toEqual([]);
  });
});

describe("signInSlowDown", () => {
  it("limits codes per email (one mailbox, any spelling) and per IP", async () => {
    await signInSlowDown("Priya.Shah+x@gmail.com");
    await signInSlowDown("priyashah@gmail.com");
    const [first, , second] = fake.upstash.calls;
    expect(first).toMatchObject({ limit: 5, key: expect.stringMatching(/^signin:email:/) });
    expect(second!.key).toBe(first!.key);
    expect(fake.upstash.calls[1]).toMatchObject({
      limit: 10,
      key: expect.stringMatching(/^signin:ip:/),
    });
    fake.upstash.denyKeys = ["signin:email"];
    expect(await signInSlowDown("a@b.co")).toMatchObject({
      message: expect.stringMatching(/sign-in codes/),
    });
  });
});
