// Which keys do what in the create-ad wizard (listed for users in config/commands.ts).
// Pure: used by the wizard and tested.

export type WizardShortcut =
  | { type: "next" }
  | { type: "back" }
  | { type: "save" }
  | { type: "help" }
  | { type: "step"; step: number };

type Keys = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "repeat">;

/**
 * `typing`: the keyboard is in a field, so letters belong to it. `singleKeys`: the user keeps
 * one-letter shortcuts on (they can be switched off, WCAG 2.1.4).
 */
export function wizardShortcut(
  event: Keys,
  { typing, singleKeys, steps }: { typing: boolean; singleKeys: boolean; steps: number },
): WizardShortcut | null {
  if (event.repeat || event.altKey) return null;
  if (event.ctrlKey || event.metaKey) {
    if (event.shiftKey) return null;
    if (event.key === "Enter") return { type: "next" };
    if (event.key.toLowerCase() === "s") return { type: "save" };
    return null;
  }
  if (typing || !singleKeys) return null;
  if (event.key === "?") return { type: "help" };
  if (event.shiftKey) return null;
  if (event.key === "n") return { type: "next" };
  if (event.key === "b") return { type: "back" };
  const step = /^[1-9]$/.test(event.key) ? Number(event.key) : 0;
  return step >= 1 && step <= steps ? { type: "step", step } : null;
}

/** Fields where a letter means something: text boxes, selects and their lists. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLInputElement) {
    return !["radio", "checkbox", "button", "submit", "range", "color"].includes(target.type);
  }
  return Boolean(
    target.closest(
      "textarea, select, [role=combobox], [role=listbox], [role=menu], [role=textbox]",
    ),
  );
}
