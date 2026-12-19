import { describe, expect, it } from "vitest";
import { orderVersions, shortVersionLabel, versionLabel, type VersionRow } from "./versions";

const row = (
  id: string,
  kind: VersionRow["kind"],
  created_at: string,
  extra: Partial<VersionRow> = {},
): VersionRow => ({ id, kind, created_at, parent_variant_id: null, language: "english", ...extra });

describe("orderVersions", () => {
  it("puts each translation after its version, with that version's hook number", () => {
    const rows = [
      row("h2", "hook", "2026-12-19T10:00:02Z"),
      row("t-hi", "translation", "2026-12-19T11:00:00Z", {
        parent_variant_id: "main",
        language: "hindi",
      }),
      row("main", "original", "2026-12-19T10:00:01Z"),
      row("t-h2", "translation", "2026-12-19T11:00:01Z", {
        parent_variant_id: "h2",
        language: "hinglish",
      }),
      row("t-lost", "translation", "2026-12-19T11:00:02Z", {
        parent_variant_id: "gone",
        language: "hindi",
      }),
    ];
    const ordered = orderVersions(rows);
    expect(ordered.map((item) => [item.variant.id, item.hookNumber, item.translation])).toEqual([
      ["main", 1, null],
      ["t-hi", 1, "Hindi"],
      ["h2", 2, null],
      ["t-h2", 2, "Hinglish"],
      ["t-lost", 0, "Hindi"],
    ]);
    expect(ordered.map(versionLabel)).toEqual([
      "Main ad (hook 1)",
      "Hook 1 · Hindi",
      "Hook variation 2",
      "Hook 2 · Hinglish",
      "Hindi",
    ]);
    expect(ordered.map(shortVersionLabel).slice(0, 3)).toEqual([
      "Hook 1",
      "Hook 1 · Hindi",
      "Hook 2",
    ]);
  });
});
