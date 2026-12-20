/**
 * The look of the admin pages' native selects. In its own file without "use client": a server
 * page that imports a text from a "use client" file doesn't get the text.
 */
export const adminSelectClass =
  "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60 touch:h-11";
