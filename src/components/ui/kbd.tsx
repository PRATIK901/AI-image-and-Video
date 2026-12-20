"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/** "⌘" on Apple devices, else "Ctrl" (the server always says "Ctrl"). */
export const useModKey = () =>
  useSyncExternalStore(
    noop,
    () => (/mac|iphone|ipad/i.test(navigator.userAgent) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );

/** Keys of a shortcut as little key caps, e.g. <Kbd keys={["mod", "K"]} />. "mod" = Ctrl / ⌘. */
export function Kbd({ keys, className }: { keys: readonly string[]; className?: string }) {
  const mod = useModKey();
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {keys.map((key) => (
        <kbd
          key={key}
          className="inline-grid h-5 min-w-5 place-items-center rounded border border-border-strong bg-white/5 px-1 font-sans text-[11px] font-medium text-muted-foreground"
        >
          {key === "mod" ? mod : key}
        </kbd>
      ))}
    </span>
  );
}
