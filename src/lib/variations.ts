import type { HookStyleId } from "@config/hooks";

// "Make more variations" on a finished ad: which of the script's saved hooks aren't ads yet.
// Pure: used by the dialog (browser) and the server check (src/server/variations.ts).

export type VariationHook = { style: HookStyleId; text: string };

/** Hook text for comparing: same words, any spacing or capitals. */
export const hookKey = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** The script's hooks that are not an ad of this project yet (each once, in order). */
export function unusedHooks(hooks: VariationHook[], usedTexts: (string | null)[]) {
  const seen = new Set(usedTexts.flatMap((text) => (text ? [hookKey(text)] : [])));
  return hooks.filter((hook) => {
    const key = hookKey(hook.text);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
