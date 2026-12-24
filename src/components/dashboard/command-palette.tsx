"use client";

import { LoaderCircleIcon, SearchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";

// The command palette: Ctrl / Cmd + K (or the search button) anywhere in /app. Type to jump to a
// section, an ad, a draft, a product or a template, or to run an action. ↑ ↓ choose, Enter
// opens, Esc closes. Words and actions: config/commands.ts; matching: src/lib/commands.ts;
// ads and products are searched on the server (searchApp).
//
// This file is the light part on every /app page (shortcut, button, dialog). The search itself
// is in command-palette-body.tsx and downloads when the browser is idle, or at the first open.

export type Workspace = { id: string; name: string };

const loadBody = () => import("@/components/dashboard/command-palette-body");
const PaletteBody = dynamic(() => loadBody().then((module) => module.PaletteBody), {
  loading: () => (
    <p
      role="status"
      className="flex h-13 items-center gap-3 border-b border-border px-4 text-sm text-muted-foreground"
    >
      <LoaderCircleIcon aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
      Loading search…
    </p>
  ),
});

// Open / closed lives outside React, so any button can open the one palette.
let open = false;
const listeners = new Set<() => void>();
export function setCommandPalette(next: boolean) {
  open = next;
  listeners.forEach((listener) => listener());
}
const useOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => false,
  );

/** The palette itself; one per page, in the top bar. */
export function CommandPalette({
  workspaces,
  currentId,
}: {
  workspaces: Workspace[];
  currentId: string;
}) {
  const isOpen = useOpen();

  // Fetch the search code once the page is quiet, so the first open is instant.
  useEffect(() => {
    if (typeof window.requestIdleCallback !== "function") {
      const timer = window.setTimeout(loadBody, 3000); // Safari
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(() => void loadBody(), { timeout: 5000 });
    return () => window.cancelIdleCallback(idle);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      if (event.altKey || event.shiftKey) return;
      event.preventDefault(); // browsers use Ctrl+K for their own search
      // not on top of another dialog (it may hold unsaved text)
      if (!open && document.querySelector("[role=dialog]")) return;
      setCommandPalette(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={setCommandPalette}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 max-sm:h-[calc(85dvh-var(--keyboard-inset,0px))] sm:top-[12dvh] sm:max-w-xl sm:translate-y-0"
      >
        <DialogTitle className="sr-only">Search and commands</DialogTitle>
        <DialogDescription className="sr-only">
          Type to find a page, an ad, a product or an action. Use the arrow keys and Enter.
        </DialogDescription>
        {/* Mounted only while open, so it always starts empty. */}
        <PaletteBody workspaces={workspaces} currentId={currentId} />
      </DialogContent>
    </Dialog>
  );
}

/** The search button in the top bar (tablets and computers; phones have it under "More"). */
export function CommandPaletteButton() {
  return (
    <button
      type="button"
      onClick={() => setCommandPalette(true)}
      aria-keyshortcuts="Control+K Meta+K"
      className="hidden h-9 items-center gap-2 rounded-full border border-border bg-white/[0.02] px-3 text-sm text-muted-foreground transition-colors outline-none hover:border-border-strong hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 sm:inline-flex touch:h-11"
    >
      <SearchIcon aria-hidden className="size-4" />
      <span>Search</span>
      <Kbd keys={["mod", "K"]} className="hidden md:inline-flex" />
    </button>
  );
}
