// Shared by the tag lists in config/ (presenters, voices).

/** Label of a tag value, e.g. labelOf(presenterSettings, "casual_selfie") → "Selfie". */
export const labelOf = (list: readonly { id: string; label: string }[], id: string | null) =>
  list.find((item) => item.id === id)?.label ?? id ?? "";
