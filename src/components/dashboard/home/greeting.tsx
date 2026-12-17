"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** "Good morning" / "Good afternoon" / "Good evening" by the visitor's own clock. */
function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// The server doesn't know the visitor's time, so it says "Welcome back" and the browser swaps
// in the time-based greeting right after loading (no hydration mismatch).
export function Greeting({ firstName }: { firstName: string }) {
  const greeting = useSyncExternalStore(noop, timeGreeting, () => "Welcome back");
  return (
    <h1 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl">
      {greeting}
      {firstName ? `, ${firstName}` : ""} <span aria-hidden>👋</span>
    </h1>
  );
}
