"use client";

import { useId, useSyncExternalStore } from "react";
import { wizardShortcutList } from "@config/commands";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// The wizard's shortcut list ("?" or the keyboard button), with a switch for the one-letter
// ones: people who use speech input or press keys by accident can turn them off. Remembered in
// this browser. Which key does what: src/lib/shortcuts.ts.

const KEY = "wizard-single-keys";
const listeners = new Set<() => void>();
const read = () => localStorage.getItem(KEY) !== "off";

/** Are one-letter shortcuts on (the default)? */
export const useSingleKeys = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read,
    () => true,
  );

function setSingleKeys(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((listener) => listener());
}

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const singleKeys = useSingleKeys();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Make an ad without leaving the keyboard.</DialogDescription>
        </DialogHeader>
        <dl className="divide-y divide-border">
          {wizardShortcutList.map((shortcut) => (
            <div
              key={shortcut.label}
              className={cn(
                "flex items-center justify-between gap-4 py-2.5",
                shortcut.single && !singleKeys && "opacity-50",
              )}
            >
              <dt>{shortcut.label}</dt>
              <dd className="shrink-0">
                <Kbd keys={shortcut.keys} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-3">
          <p id={`${id}-single`}>
            One-key shortcuts
            <span className="block text-xs text-muted-foreground">
              They never work while you type in a field.
            </span>
          </p>
          <Switch
            checked={singleKeys}
            onCheckedChange={setSingleKeys}
            aria-labelledby={`${id}-single`}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
