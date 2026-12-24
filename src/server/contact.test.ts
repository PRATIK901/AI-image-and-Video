import { beforeEach, describe, expect, it, vi } from "vitest";

// The contact form's server side against a fake database, rate limiter and mailer.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  inserted: [] as Row[],
  insertError: null as { message: string } | null,
  busy: null as { message: string; retryAfterSeconds: number } | null,
  limited: [] as string[],
  sent: [] as Row[],
  afterTasks: [] as (() => Promise<void>)[],
  sendFails: false,
  noAdminEmail: false,
}));

vi.mock("next/server", () => ({
  after: (task: () => Promise<void>) => fake.afterTasks.push(task),
}));
vi.mock("@/lib/env", () => ({
  serverEnv: {
    get ADMIN_EMAIL() {
      // like src/lib/env.ts when the setting is missing
      if (fake.noAdminEmail) throw new Error("ADMIN_EMAIL is missing");
      return "team@example.com";
    },
  },
}));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  sendEmail: async (message: Row) => {
    if (fake.sendFails) throw new Error("Resend is down");
    fake.sent.push(message);
    return { id: "email-1" };
  },
}));
vi.mock("@/server/rate-limit", () => ({
  contactSlowDown: async (email: string) => {
    fake.limited.push(email);
    return fake.busy;
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      insert: (row: Row) => {
        fake.inserted.push(row);
        return {
          select: () => ({
            single: async () =>
              fake.insertError
                ? { data: null, error: fake.insertError }
                : { data: { id: "msg-1" }, error: null },
          }),
        };
      },
    }),
  }),
}));

const { contactEmail, sendContactMessage } = await import("./contact");

const message = {
  name: "Asha Rao",
  email: "asha@brand.in",
  company: "",
  topic: "Sales & plans" as const,
  message: "We'd like an agency setup for 12 brands, <b>please</b> call us.",
};

const runAfter = async () => {
  for (const task of fake.afterTasks.splice(0)) await task();
};

beforeEach(() => {
  fake.inserted = [];
  fake.insertError = null;
  fake.busy = null;
  fake.limited = [];
  fake.sent = [];
  fake.afterTasks = [];
  fake.sendFails = false;
  fake.noAdminEmail = false;
});

describe("sendContactMessage", () => {
  it("saves the message, then emails the team with Reply-To = the visitor", async () => {
    expect(await sendContactMessage(message)).toEqual({ ok: true });
    expect(fake.limited).toEqual(["asha@brand.in"]);
    expect(fake.inserted).toEqual([
      {
        name: "Asha Rao",
        email: "asha@brand.in",
        company: null,
        topic: "Sales & plans",
        message: message.message,
      },
    ]);
    expect(fake.sent).toHaveLength(0); // only after the response
    await runAfter();
    expect(fake.sent).toHaveLength(1);
    expect(fake.sent[0]).toMatchObject({ to: "team@example.com", replyTo: "asha@brand.in" });
  });

  it("checks the fields again on the server (never trusts the browser)", async () => {
    const result = await sendContactMessage({ ...message, message: "too short" });
    expect(result).toEqual({ error: expect.stringMatching(/at least 20 characters/) });
    expect(fake.inserted).toHaveLength(0);
    expect(fake.limited).toHaveLength(0);
  });

  it("answers bots that fill in the hidden field without saving anything", async () => {
    expect(await sendContactMessage(message, "https://spam.example")).toEqual({ ok: true });
    expect(fake.inserted).toHaveLength(0);
    expect(fake.afterTasks).toHaveLength(0);
  });

  it("stops floods with the limiter's message", async () => {
    fake.busy = { message: "Please wait 20 minutes", retryAfterSeconds: 1200 };
    expect(await sendContactMessage(message)).toEqual({ error: "Please wait 20 minutes" });
    expect(fake.inserted).toHaveLength(0);
  });

  it("says so when the message can't be saved, and keeps it when only the email fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fake.insertError = { message: "db down" };
    expect(await sendContactMessage(message)).toEqual({ error: expect.stringMatching(/email us/) });
    expect(fake.afterTasks).toHaveLength(0);

    fake.insertError = null;
    fake.sendFails = true;
    expect(await sendContactMessage(message)).toEqual({ ok: true });
    await expect(runAfter()).resolves.toBeUndefined(); // logged, never thrown
    expect(error).toHaveBeenCalledWith(
      "Contact message msg-1: admin email failed",
      expect.any(Error),
    );
    error.mockRestore();
  });
});

it("still says sent when ADMIN_EMAIL is missing (the message is saved; the error is logged)", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.noAdminEmail = true;
  expect(await sendContactMessage(message)).toEqual({ ok: true });
  expect(fake.inserted).toHaveLength(1);
  await runAfter();
  expect(fake.sent).toHaveLength(0);
  expect(error).toHaveBeenCalledWith(
    "Contact message msg-1: admin email failed",
    expect.any(Error),
  );
  error.mockRestore();
});

describe("contactEmail", () => {
  it("escapes the visitor's words in the HTML", () => {
    const email = contactEmail({ id: "msg-1", ...message });
    expect(email.html).toContain("&#60;b&#62;please&#60;/b&#62;");
    expect(email.html).not.toContain("<b>please</b>");
    expect(email.text).toContain("Brand or company: not given");
    expect(email.subject).toContain("Sales & plans — Asha Rao");
  });
});
