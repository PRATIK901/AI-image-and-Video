import { beforeEach, describe, expect, it, vi } from "vitest";

// models.ts is server-only and reads Supabase: replace both with stand-ins.
vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  tables: {} as Record<string, unknown[]>,
  filters: [] as [string, unknown][],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    // from(table).select(…).eq(…).order(…) → await gives the table's fake rows
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => {
          db.filters.push([column, value]);
          return query;
        },
        order: () => query,
        then: (resolve: (result: { data: unknown[]; error: null }) => void) =>
          resolve({ data: db.tables[table] ?? [], error: null }),
      };
      return query;
    },
  }),
}));

const { getEnabledModels, getTierPreset } = await import("@/server/models");

const model = (slug: string, type: string, enabled = true) => ({ slug, type, enabled });

beforeEach(() => {
  db.filters = [];
  db.tables = {
    models: [model("flashtalk", "avatar"), model("kling-avatar-v2-pro", "avatar")],
    ad_tier_presets: [
      {
        tier: "standard",
        broll_clips: 2,
        broll_clip_seconds: 5,
        avatar: model("flashtalk", "avatar"),
        voice: model("minimax-speech-2.8-turbo", "voice"),
        broll: model("seedance-2.0-fast", "video"),
      },
      {
        tier: "premium",
        broll_clips: 2,
        broll_clip_seconds: 5,
        avatar: model("kling-avatar-v2-pro", "avatar"),
        voice: model("minimax-speech-2.8-turbo", "voice"),
        broll: model("kling-3.0-pro", "video", false),
      },
    ],
  };
});

describe("getEnabledModels", () => {
  it("asks only for enabled models of the given type", async () => {
    const models = await getEnabledModels("avatar");
    expect(models.map((m) => m.slug)).toEqual(["flashtalk", "kling-avatar-v2-pro"]);
    expect(db.filters).toEqual([
      ["type", "avatar"],
      ["enabled", true],
    ]);
  });
});

describe("getTierPreset", () => {
  it("returns the tier's presenter, voice and B-roll models", async () => {
    const preset = await getTierPreset("standard");
    expect({
      avatar: preset.avatar.slug,
      voice: preset.voice.slug,
      broll: preset.broll.slug,
      clips: preset.brollClips,
      seconds: preset.brollClipSeconds,
    }).toEqual({
      avatar: "flashtalk",
      voice: "minimax-speech-2.8-turbo",
      broll: "seedance-2.0-fast",
      clips: 2,
      seconds: 5,
    });
  });

  it("refuses a preset that uses a switched-off model", async () => {
    await expect(getTierPreset("premium")).rejects.toThrow(/switched-off models: kling-3.0-pro/);
  });

  it("explains how to fix a missing preset", async () => {
    await expect(getTierPreset("hd")).rejects.toThrow(/npm run db:seed-models/);
  });
});
