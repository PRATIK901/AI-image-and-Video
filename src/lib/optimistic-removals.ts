"use client";

import { useSyncExternalStore } from "react";

// Optimistic deletes: a deleted thing disappears from every list at once, while the server is
// still deleting it, and comes back if that fails. Kept outside React because the click often
// happens on another page (an ad's own page) than the list that has to hide it.
// Lists wrap each item in <RemovableItem id={…}> (src/components/dashboard/removable-item.tsx).

const removed = new Set<string>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Is this item being deleted (or already gone)? */
export const useRemoved = (id: string) =>
  useSyncExternalStore(
    subscribe,
    () => removed.has(id),
    () => false,
  );

/**
 * Hides the item, runs the delete and returns its result; puts the item back when the result
 * is an error (or the connection broke: then the error says so).
 */
export async function removeOptimistically<Result extends object>(
  id: string,
  remove: () => Promise<Result>,
): Promise<Result | { error: string }> {
  removed.add(id);
  changed();
  let result: Result | { error: string };
  try {
    result = await remove();
  } catch (cause) {
    console.error("Delete failed:", cause);
    result = { error: "Couldn't delete it. Check your connection and try again." };
  }
  if ("error" in result) {
    removed.delete(id);
    changed();
  }
  return result;
}
