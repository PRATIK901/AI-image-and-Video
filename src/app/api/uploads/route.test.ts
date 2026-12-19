import { beforeEach, describe, expect, it, vi } from "vitest";

// Stand-ins for the signed-in user (Supabase) and for R2.
const state = vi.hoisted(() => ({
  claims: { sub: "user-1" } as object | null,
  isMember: true,
  signed: [] as unknown[],
}));

const limit = vi.hoisted(() => ({
  block: null as { message: string; retryAfterSeconds: number } | null,
  who: [] as unknown[],
}));
vi.mock("@/server/rate-limit", () => ({
  slowDown: async (action: string, who: unknown) => (limit.who.push([action, who]), limit.block),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    rpc: async () => ({ data: state.isMember, error: null }),
  }),
}));
vi.mock("@/lib/r2", () => ({
  getSignedUploadUrl: async (input: unknown) => {
    state.signed.push(input);
    return {
      url: "https://media.acc.r2.cloudflarestorage.com/x?X-Amz-Signature=s",
      headers: { "Content-Type": "image/png" },
      expiresAt: "2026-12-17T12:05:00.000Z",
    };
  },
  getPublicUrl: (key: string) => `https://cdn.example.com/${key}`,
}));

const { POST } = await import("./route");

const WS = "11111111-1111-4111-8111-111111111111";
const call = (body: unknown) =>
  POST(new Request("http://localhost/api/uploads", { method: "POST", body: JSON.stringify(body) }));
const valid = { workspaceId: WS, kind: "logo", contentType: "image/png", size: 5000 };

beforeEach(() => {
  state.claims = { sub: "user-1" };
  state.isMember = true;
  state.signed = [];
  limit.block = null;
  limit.who = [];
});

describe("POST /api/uploads", () => {
  it("gives a member a signed URL for a key in their workspace folder", async () => {
    const response = await call(valid);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const ticket = await response.json();
    expect(ticket.key).toMatch(new RegExp(`^workspaces/${WS}/logos/[0-9a-f-]{36}\\.png$`));
    expect(ticket.publicUrl).toBe(`https://cdn.example.com/${ticket.key}`);
    expect(state.signed).toEqual([{ key: ticket.key, contentType: "image/png", size: 5000 }]);
  });

  it("counts uploads per user and says when to come back (429)", async () => {
    expect((await call(valid)).status).toBe(200);
    expect(limit.who).toEqual([["upload", { userId: "user-1", workspaceId: WS }]]);
    limit.block = { message: "Slow down a little.", retryAfterSeconds: 120 };
    const response = await call(valid);
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("120");
    expect(await response.json()).toEqual({ error: "Slow down a little." });
    expect(state.signed).toHaveLength(1);
  });

  it("refuses visitors who aren't signed in", async () => {
    state.claims = null;
    expect((await call(valid)).status).toBe(401);
  });

  it("refuses workspaces the user isn't a member of", async () => {
    state.isMember = false;
    const response = await call(valid);
    expect(response.status).toBe(403);
    expect(state.signed).toEqual([]);
  });

  it("refuses files that aren't allowed, with the reason", async () => {
    const response = await call({ ...valid, size: 50 * 1024 * 1024 });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/2 MB or smaller/);
    expect((await call({ ...valid, contentType: "image/svg+xml" })).status).toBe(400);
    expect(
      (await POST(new Request("http://localhost/api/uploads", { method: "POST", body: "{" })))
        .status,
    ).toBe(400);
  });
});
