"use client";

import { useSyncExternalStore } from "react";

// A real mouse/trackpad (desktop). Touch screens don't match.
const query = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * true = device with a mouse, false = touch device,
 * null = not known yet (during the server render and first paint).
 */
export function useCanHover(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => null,
  );
}
