"use client";

import { useSyncExternalStore } from "react";
import { isSlowConnection, type ConnectionInfo } from "@/lib/video-rules";

// The visitor's connection, live: "offline", "slow" (data saver, 2G, 3G) or "ok".
// iPhones only tell online / offline, so there "slow" never shows.

type ConnectionSource = ConnectionInfo &
  Partial<Pick<EventTarget, "addEventListener" | "removeEventListener">>;

export const browserConnection = () =>
  (navigator as Navigator & { connection?: ConnectionSource }).connection;

/** Calls `onChange` when the connection changes; returns the function that stops it. */
export function watchConnection(onChange: () => void): () => void {
  const connection = browserConnection();
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  connection?.addEventListener?.("change", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
    connection?.removeEventListener?.("change", onChange);
  };
}

/** null = not known yet (server render and first paint). */
export function useConnection(): "offline" | "slow" | "ok" | null {
  return useSyncExternalStore(
    watchConnection,
    () => (!navigator.onLine ? "offline" : isSlowConnection(browserConnection()) ? "slow" : "ok"),
    () => null,
  );
}
