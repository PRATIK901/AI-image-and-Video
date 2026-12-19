import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emailSamples } from "@/emails/samples";

// queueEmail / deliverEmail / drainEmails against an in-memory outbox and a fake Resend.

vi.mock("server-only", () => ({}));
type Outbox = {
  id: string;
  dedupe_key: string;
  template: string;
  to_email: string;
  user_id: string | null;
  workspace_id: string | null;
  props: unknown;
  status: string;
  attempts: number;
  last_error: string | null;
  provider_message_id: string | null;
};
type Prefs = { ad_updates: boolean; credit_alerts: boolean; monthly_summary: boolean } | null;
const state = vi.hoisted(() => ({
  people: {} as Record<string, { email: string | null; prefs: Prefs }>,
  outbox: [] as Outbox[],
  sent: [] as Record<string, unknown>[],
  sendError: null as Error | null,
  configured: true,
  later: [] as (() => Promise<unknown>)[],
  dbDown: false,
}));

vi.mock("next/server", () => ({
  after: (task: () => Promise<unknown>) => void state.later.push(task),
}));
vi.mock("@/lib/email", () => ({
  emailConfigured: () => state.configured,
  sendEmail: async (message: Record<string, unknown>) => {
    if (state.sendError) throw state.sendError;
    state.sent.push(message);
    return { id: `msg-${state.sent.length}` };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      let id = "";
      const query = {
        select: () => query,
        eq: (_column: string, value: string) => ((id = value), query),
        maybeSingle: async () => {
          if (state.dbDown) return { data: null, error: { message: "db down" } };
          const person = state.people[id];
          if (table === "profiles") {
            return {
              data: person ? { email: person.email, email_preferences: person.prefs } : null,
              error: null,
            };
          }
          return { data: person?.prefs ?? null, error: null }; // email_preferences
        },
        upsert: (
          row: Omit<Outbox, "id" | "status" | "attempts" | "last_error" | "provider_message_id">,
        ) => ({
          select: async () => {
            if (state.outbox.some((item) => item.dedupe_key === row.dedupe_key)) {
              return { data: [], error: null };
            }
            const item: Outbox = {
              ...row,
              id: `e${state.outbox.length + 1}`,
              status: "pending",
              attempts: 0,
              last_error: null,
              provider_message_id: null,
            };
            state.outbox.push(item);
            return { data: [{ id: item.id }], error: null };
          },
        }),
      };
      return query;
    },
    rpc: async (name: string, args: Record<string, unknown>) => {
      const row = state.outbox.find((item) => item.id === args.p_id);
      if (name === "claim_email") {
        if (!row || !["pending", "failed"].includes(row.status)) return { data: [], error: null };
        if (row.attempts >= (args.p_max_attempts as number)) return { data: [], error: null };
        Object.assign(row, { status: "sending", attempts: row.attempts + 1 });
        return { data: [{ ...row }], error: null };
      }
      if (name === "finish_email") {
        if (row?.status === "sending") {
          Object.assign(row, {
            status: args.p_status,
            last_error: args.p_error ?? null,
            provider_message_id: args.p_message_id ?? row.provider_message_id,
          });
        }
        return { data: null, error: null };
      }
      if (name === "due_emails") {
        const due = state.outbox.filter((item) => ["pending", "failed"].includes(item.status));
        return { data: due.map((item) => ({ id: item.id })), error: null };
      }
      throw new Error(`unexpected rpc ${name}`);
    },
  }),
}));

const { deliverEmail, drainEmails, queueEmail, wantsEmail } = await import("./email-queue");

const USER = "11111111-1111-4111-8111-111111111111";
const lowCredits = () => ({
  template: "low-credits" as const,
  props: emailSamples["low-credits"],
  key: "low-credits:ws:1",
  userId: USER,
  workspaceId: null,
});
const runLater = async () => {
  const tasks = state.later.splice(0);
  for (const task of tasks) await task();
};

beforeEach(() => {
  vi.stubEnv("WEBHOOK_SECRET", "a".repeat(64));
  state.people = { [USER]: { email: "priya@example.com", prefs: null } };
  state.outbox = [];
  state.sent = [];
  state.sendError = null;
  state.configured = true;
  state.later = [];
  state.dbDown = false;
});
afterEach(() => vi.unstubAllEnvs());

describe("wantsEmail", () => {
  it("always sends account emails, and everything when there are no preferences", () => {
    const off = { ad_updates: false, credit_alerts: false, monthly_summary: false };
    expect(wantsEmail(off, "account")).toBe(true);
    expect(wantsEmail(null, "monthly_summary")).toBe(true);
    expect(wantsEmail(off, "ad_updates")).toBe(false);
    expect(wantsEmail({ ...off, credit_alerts: true }, "credit_alerts")).toBe(true);
  });
});

describe("queueEmail", () => {
  it("saves the email, then sends it after the response", async () => {
    expect(await queueEmail(lowCredits())).toBe("queued");
    expect(state.outbox[0]).toMatchObject({ to_email: "priya@example.com", status: "pending" });
    expect(state.sent).toEqual([]); // not before the response
    await runLater();
    expect(state.outbox[0]).toMatchObject({
      status: "sent",
      attempts: 1,
      provider_message_id: "msg-1",
    });
    const message = state.sent[0]!;
    expect(message).toMatchObject({
      to: "priya@example.com",
      subject: "Only 150 credits left",
      idempotencyKey: "email-e1",
    });
    expect(message.html).toContain("/email/unsubscribe?token=");
    expect(message.headers).toMatchObject({
      "List-Unsubscribe": expect.stringMatching(/^<.*\/api\/email\/unsubscribe\?token=.*>$/),
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it("queues the same key only once", async () => {
    await queueEmail(lowCredits());
    expect(await queueEmail(lowCredits())).toBe("duplicate");
    expect(state.outbox).toHaveLength(1);
  });

  it("respects the person's switches, but always sends account emails", async () => {
    state.people[USER]!.prefs = { ad_updates: true, credit_alerts: false, monthly_summary: true };
    expect(await queueEmail(lowCredits())).toBe("opted-out");
    state.people[USER]!.prefs = { ad_updates: false, credit_alerts: false, monthly_summary: false };
    expect(
      await queueEmail({
        template: "welcome",
        props: emailSamples.welcome,
        key: "welcome:1",
        userId: USER,
      }),
    ).toBe("queued");
    await runLater();
    expect(state.sent[0]).toMatchObject({ subject: expect.stringMatching(/^Welcome/) });
    expect(state.sent[0]!.headers).toBeUndefined(); // account email: no unsubscribe
  });

  it("never throws: bad props, no address or a broken database are just reported", async () => {
    expect(await queueEmail({ ...lowCredits(), props: { workspaceName: "", balance: 1 } })).toBe(
      "error",
    );
    state.people[USER]!.email = null;
    expect(await queueEmail(lowCredits())).toBe("no-address");
    state.dbDown = true;
    expect(await queueEmail(lowCredits())).toBe("error");
    expect(state.outbox).toEqual([]);
  });

  it("leaves bulk emails for the cron", async () => {
    await queueEmail({ ...lowCredits(), deliver: "later" });
    expect(state.later).toEqual([]);
    expect(await drainEmails(10)).toEqual({ sent: 1, failed: 0, skipped: 0, busy: 0 });
  });
});

describe("deliverEmail", () => {
  it("records a failure (to retry later) instead of throwing", async () => {
    state.sendError = new Error("Email not sent (HTTP 500)");
    await queueEmail(lowCredits());
    await runLater();
    expect(state.outbox[0]).toMatchObject({
      status: "failed",
      last_error: "Email not sent (HTTP 500)",
    });
    state.sendError = null;
    expect(await drainEmails(10)).toMatchObject({ sent: 1 }); // the cron's retry
    expect(state.outbox[0]).toMatchObject({ status: "sent", attempts: 2 });
  });

  it("skips when email isn't set up, or the person switched it off after it was queued", async () => {
    state.configured = false;
    await queueEmail(lowCredits());
    await runLater();
    expect(state.outbox[0]).toMatchObject({
      status: "skipped",
      last_error: expect.stringMatching(/RESEND_API_KEY/),
    });

    state.configured = true;
    await queueEmail({ ...lowCredits(), key: "low-credits:ws:2", deliver: "later" });
    state.people[USER]!.prefs = { ad_updates: true, credit_alerts: false, monthly_summary: true };
    expect(await deliverEmail("e2")).toBe("skipped");
    expect(state.sent).toEqual([]);
  });

  it("sends a claimed email only once", async () => {
    await queueEmail({ ...lowCredits(), deliver: "later" });
    expect(await deliverEmail("e1")).toBe("sent");
    expect(await deliverEmail("e1")).toBe("busy");
    expect(state.sent).toHaveLength(1);
  });
});
