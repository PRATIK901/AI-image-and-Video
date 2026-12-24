import { beforeEach, describe, expect, it, vi } from "vitest";

// checkText / checkModeration with the text model and the database replaced by fakes.

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  checked: [] as string[],
  audit: [] as Record<string, unknown>[],
  auditFails: false,
  down: false,
}));
vi.mock("@/server/llm", () => ({
  moderateText: async (text: string) => {
    if (fake.down) throw new Error("text model unreachable");
    fake.checked.push(text);
    return /kohli|cures/i.test(text)
      ? { allowed: false, reasons: [{ category: "real_person", detail: "Virat Kohli" }] }
      : { allowed: true, reasons: [] };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        if (fake.auditFails) return { error: { message: "db down" } };
        fake.audit.push(row);
        return { error: null };
      },
    }),
  }),
}));

const { checkModeration, checkText } = await import("./moderation");
const context = { surface: "image_notes" as const, workspaceId: "ws-1", userId: "user-1" };

beforeEach(() => {
  fake.checked = [];
  fake.audit = [];
  fake.auditFails = false;
  fake.down = false;
});

describe("checkText", () => {
  it("lets clean text through without logging", async () => {
    expect(await checkText("A soft studio light", context)).toEqual({ allowed: true });
    expect(await checkText("   ", context)).toEqual({ allowed: true });
    expect(fake.checked).toEqual(["A soft studio light"]);
    expect(fake.audit).toEqual([]);
  });

  it("blocks with a polite message and logs the block for review", async () => {
    const check = await checkText(
      "Like Virat Kohli",
      { ...context, target: { table: "products", id: "p-1" } },
      "These notes",
    );
    expect(check).toMatchObject({ allowed: false });
    expect(check.allowed === false && check.message).toMatch(
      /^These notes can't be used: it names/,
    );
    expect(fake.audit).toEqual([
      {
        workspace_id: "ws-1",
        actor_id: "user-1",
        action: "moderation.text_blocked",
        target_table: "products",
        target_id: "p-1",
        details: {
          surface: "image_notes",
          categories: ["real_person"],
          reasons: [{ category: "real_person", detail: "Virat Kohli" }],
          excerpt: "Like Virat Kohli",
        },
      },
    ]);
  });

  it("checks long text in full, in parts", async () => {
    await checkText(`${"a".repeat(4000)}cures`, context);
    expect(fake.checked.map((part) => part.length)).toEqual([4000, 5]);
  });

  it("never lets text through when the checker is down: it throws, callers refuse", async () => {
    fake.down = true;
    await expect(checkText("A soft studio light", context)).rejects.toThrow(/unreachable/);
    expect(fake.audit).toEqual([]);
  });

  it("still blocks when the log can't be written", async () => {
    fake.auditFails = true;
    expect((await checkText("Virat Kohli", context)).allowed).toBe(false);
  });
});

describe("checkModeration (the job gate)", () => {
  it("checks image and video prompts only", async () => {
    const blocked = await checkModeration({
      workspaceId: "ws-1",
      kind: "image",
      input: { prompt: "Virat Kohli holding the serum" },
      adProjectId: null,
    });
    expect(blocked).toMatchObject({ allowed: false });
    expect(fake.audit[0]).toMatchObject({ details: { surface: "job_prompt" } });

    fake.checked = [];
    expect(
      await checkModeration({ workspaceId: "ws-1", kind: "voice", input: { prompt: "Kohli" } }),
    ).toEqual({ allowed: true });
    expect(
      await checkModeration({ workspaceId: "ws-1", kind: "broll", input: { image_url: "x" } }),
    ).toEqual({ allowed: true });
    expect(fake.checked).toEqual([]);
  });
});
