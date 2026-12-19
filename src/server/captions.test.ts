import { beforeEach, describe, expect, it, vi } from "vitest";

// Editing a finished ad's captions: the rules (editedCues) and editAdCaptions() against a tiny
// fake database. The text check is a fake too.

vi.mock("server-only", () => ({}));
type Row = Record<string, unknown>;
const fake = vi.hoisted(() => ({
  variant: null as Row | null,
  rpc: [] as [string, Row][],
  rpcError: null as { message: string } | null,
  allowed: true,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: fake.variant, error: null }),
    };
    return {
      from: () => query,
      rpc: async (name: string, args: Row) => {
        fake.rpc.push([name, args]);
        return { data: 2, error: fake.rpcError };
      },
    };
  },
}));
vi.mock("@/server/llm", () => ({
  moderateText: async () =>
    fake.allowed
      ? { allowed: true, reasons: [] }
      : { allowed: false, reasons: [{ category: "medical_claim", detail: "cures acne" }] },
}));

const { editAdCaptions, editedCues } = await import("./captions");
const { readCaptions } = await import("@/lib/captions");

const cues = [
  {
    text: "Dry skin?",
    start: 0,
    end: 1,
    words: [
      { text: "Dry", start: 0, end: 0.4 },
      { text: "skin?", start: 0.4, end: 1 },
    ],
  },
  { text: "Try this serum.", start: 1, end: 2.5 },
];

beforeEach(() => {
  fake.variant = { id: "v1", status: "ready", captions: cues, caption_rerenders: 0 };
  fake.rpc = [];
  fake.rpcError = null;
  fake.allowed = true;
});

describe("readCaptions / editedCues", () => {
  it("reads saved lines safely", () => {
    expect(readCaptions(cues)).toEqual(cues);
    expect(readCaptions(null)).toBeNull();
    expect(readCaptions([])).toBeNull();
    expect(readCaptions([{ text: 1 }])).toBeNull();
  });

  it("keeps timing; changed lines lose their word times; emptied lines go", () => {
    expect(editedCues(cues, ["Dry skin?", "Try  our serum "])).toEqual([
      cues[0],
      { text: "Try our serum", start: 1, end: 2.5 },
    ]);
    expect(editedCues(cues, ["", "Try this serum."])).toEqual([cues[1]]);
    expect(() => editedCues(cues, ["one line"])).toThrow(/changed meanwhile/);
    expect(() => editedCues(cues, ["x".repeat(61), ""])).toThrow(/too long/);
  });
});

describe("editAdCaptions", () => {
  it("saves the new lines and re-renders, with the edit limit", async () => {
    await editAdCaptions("ws-1", "v1", ["Dry skin?", "Try our serum"]);
    expect(fake.rpc).toEqual([
      [
        "rerender_ad_captions",
        {
          p_variant_id: "v1",
          p_cues: [cues[0], { text: "Try our serum", start: 1, end: 2.5 }],
          p_max_rerenders: 5,
        },
      ],
    ]);
  });

  it("refuses: not ready, nothing changed, blocked text, over the limit", async () => {
    fake.variant = { ...fake.variant, status: "rendering" };
    await expect(editAdCaptions("ws-1", "v1", ["a", "b"])).rejects.toMatchObject({
      code: "NOT_READY",
    });
    fake.variant = { ...fake.variant, status: "ready" };
    await expect(
      editAdCaptions("ws-1", "v1", ["Dry skin?", "Try this serum."]),
    ).rejects.toMatchObject({ code: "NOTHING_CHANGED" });
    fake.allowed = false;
    await expect(editAdCaptions("ws-1", "v1", ["Cures acne", ""])).rejects.toMatchObject({
      code: "BLOCKED",
    });
    fake.allowed = true;
    fake.variant = { ...fake.variant, caption_rerenders: 5 };
    await expect(editAdCaptions("ws-1", "v1", ["New", ""])).rejects.toMatchObject({
      code: "LIMIT",
    });
    fake.variant = null;
    await expect(editAdCaptions("ws-1", "v1", ["New", ""])).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(fake.rpc).toEqual([]);
  });

  it("explains a database refusal (e.g. it started rendering meanwhile)", async () => {
    fake.rpcError = { message: "NOT_READY" };
    await expect(editAdCaptions("ws-1", "v1", ["New", ""])).rejects.toMatchObject({
      code: "NOT_READY",
    });
  });
});
