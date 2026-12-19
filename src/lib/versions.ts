import { adLanguageNames, type AdLanguageId } from "@config/scripts";

// The versions of an ad in page order, with their numbers and names (pure; tested in
// versions.test.ts). The ad page, the A/B pack, single downloads and the share page all use
// it, so "hook 2" means the same video everywhere.
//
//   main ad (hook 1) → its translations → hook variation 2 → its translations → …
//   Translations share their version's hook number: "Hook 1 · Hindi" = glow-serum_hook1-hindi_…

export type VersionRow = {
  id: string;
  kind: "original" | "hook" | "translation";
  parent_variant_id: string | null;
  language: string;
  created_at: string;
};

export type NumberedVersion<T> = {
  variant: T;
  /** 1 = main ad, then the hook variations in the order they were made. */
  hookNumber: number;
  /** A translation's language name ("Hindi"), or null for the original-language versions. */
  translation: string | null;
};

export const languageName = (language: string) =>
  adLanguageNames[language as AdLanguageId] ?? language;

/** Every version in page order. A translation whose version is gone goes at the end. */
export function orderVersions<T extends VersionRow>(rows: T[]): NumberedVersion<T>[] {
  const byAge = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const hooks = byAge
    .filter((row) => row.kind !== "translation")
    .sort((a, b) => Number(b.kind === "original") - Number(a.kind === "original"));
  const translations = byAge.filter((row) => row.kind === "translation");
  const placed = new Set<string>();
  const result: NumberedVersion<T>[] = [];
  hooks.forEach((hook, index) => {
    result.push({ variant: hook, hookNumber: index + 1, translation: null });
    for (const row of translations) {
      if (row.parent_variant_id !== hook.id) continue;
      placed.add(row.id);
      result.push({ variant: row, hookNumber: index + 1, translation: languageName(row.language) });
    }
  });
  for (const row of translations) {
    if (!placed.has(row.id)) {
      result.push({ variant: row, hookNumber: 0, translation: languageName(row.language) });
    }
  }
  return result;
}

/** "Main ad (hook 1)", "Hook variation 2", "Hook 1 · Hindi". */
export function versionLabel(
  version: Pick<NumberedVersion<VersionRow>, "variant" | "hookNumber" | "translation">,
) {
  if (version.translation) {
    return version.hookNumber > 0
      ? `Hook ${version.hookNumber} · ${version.translation}`
      : version.translation;
  }
  return version.variant.kind === "original"
    ? "Main ad (hook 1)"
    : `Hook variation ${version.hookNumber}`;
}

/** Short name on the share page: "Hook 2", "Hook 1 · Hindi". */
export const shortVersionLabel = (version: NumberedVersion<VersionRow>) =>
  version.translation ? versionLabel(version) : `Hook ${version.hookNumber}`;
