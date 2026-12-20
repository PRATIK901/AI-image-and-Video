"use client";

import {
  ArrowLeftRightIcon,
  ClapperboardIcon,
  CoinsIcon,
  FileClockIcon,
  HistoryIcon,
  LayoutTemplateIcon,
  LifeBuoyIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MailIcon,
  PackageIcon,
  PackagePlusIcon,
  SearchIcon,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { adHref, appNav, createAdHref, productHref } from "@config/app";
import { paletteSearch, quickActions, sectionKeywords, type QuickActionId } from "@config/commands";
import { adTemplates } from "@config/templates";
import { signOut } from "@/app/(auth)/actions";
import { searchApp, switchWorkspace } from "@/app/(dashboard)/app/actions";
import { navIcons } from "@/components/dashboard/nav-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { findMatches, matchScore } from "@/lib/commands";
import { cn } from "@/lib/utils";
import type { WorkspaceMatches } from "@/server/search";

// The command palette: Ctrl / Cmd + K (or the search button) anywhere in /app. Type to jump to a
// section, an ad, a draft, a product or a template, or to run an action. ↑ ↓ choose, Enter
// opens, Esc closes. Words and actions: config/commands.ts; matching: src/lib/commands.ts;
// ads and products are searched on the server (searchApp).

type Command = {
  id: string;
  label: string;
  keywords?: string;
  /** Small text on the right, e.g. "Draft". */
  note?: string;
  icon: LucideIcon;
  run: () => void;
};
type Group = { title: string; commands: Command[] };
type Workspace = { id: string; name: string };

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

const actionIcons: Record<QuickActionId, LucideIcon> = {
  addProduct: PackagePlusIcon,
  buyCredits: CoinsIcon,
  creditHistory: HistoryIcon,
  emails: MailIcon,
  help: LifeBuoyIcon,
  signOut: LogOutIcon,
};

/** The palette itself; one per page, in the top bar. */
export function CommandPalette({
  workspaces,
  currentId,
}: {
  workspaces: Workspace[];
  currentId: string;
}) {
  const isOpen = useOpen();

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

function PaletteBody({ workspaces, currentId }: { workspaces: Workspace[]; currentId: string }) {
  const id = useId();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [found, setFound] = useState<{ query: string } & WorkspaceMatches>({
    query: "",
    ads: [],
    products: [],
  });
  const text = query.trim();
  const searchable = text.length >= paletteSearch.minChars;
  const searching = searchable && found.query !== text;
  // While the server looks for the new words, keep only the old results that still fit them.
  const fits = (label: string, keywords?: string | null) =>
    searchable && (!searching || matchScore({ label, keywords: keywords ?? "" }, text) > 0);

  // Ask the server once typing pauses; a slower, older answer never replaces a newer one.
  useEffect(() => {
    if (!searchable) return;
    let current = true;
    const timer = window.setTimeout(() => {
      searchApp(text)
        .catch(() => ({ ads: [], products: [] })) // offline: the pages still work
        .then((result) => {
          if (current) setFound({ query: text, ...result });
        });
    }, 180);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text, searchable]);

  const go = (href: string) => () => router.push(href);
  const runAction = (action: (typeof quickActions)[number]) =>
    action.href
      ? go(action.href)
      : () => {
          toast.info("Signing you out…");
          void signOut();
        };

  const groups: Group[] = [
    {
      title: "Go to",
      commands: findMatches(
        appNav.map((item) => ({
          id: item.id,
          label: item.label,
          keywords: sectionKeywords[item.id],
          icon: navIcons[item.id],
          run: go(item.href),
        })),
        text,
      ),
    },
    {
      title: "Your ads",
      commands: found.ads
        .filter((ad) => fits(ad.name))
        .map((ad) => ({
          id: ad.id,
          label: ad.name,
          note: ad.draft ? "Draft" : undefined,
          icon: ad.draft ? FileClockIcon : ClapperboardIcon,
          run: go(ad.draft ? createAdHref({ draft: ad.id }) : adHref(ad.id)),
        })),
    },
    {
      title: "Your products",
      commands: found.products
        .filter((product) => fits(product.name, product.brand))
        .map((product) => ({
          id: product.id,
          label: product.name,
          note: product.brand ?? undefined,
          icon: PackageIcon,
          run: go(productHref(product.id)),
        })),
    },
    {
      title: "Actions",
      commands: findMatches(
        quickActions.map((action) => ({
          id: action.id,
          label: action.label,
          keywords: action.keywords,
          icon: actionIcons[action.id],
          run: runAction(action),
        })),
        text,
      ),
    },
    {
      title: "Switch workspace",
      commands: findMatches(
        workspaces
          .filter((workspace) => workspace.id !== currentId)
          .map((workspace) => ({
            id: workspace.id,
            label: workspace.name,
            keywords: "workspace switch brand client",
            icon: ArrowLeftRightIcon,
            run: async () => {
              const result = await switchWorkspace(workspace.id);
              if (result?.error) toast.error(result.error);
              else toast.success(`Switched to ${workspace.name}.`);
            },
          })),
        text,
      ),
    },
    {
      title: "Start from a template",
      commands: text
        ? findMatches(
            adTemplates.map((template) => ({
              id: template.id,
              label: template.name,
              keywords: `template ${template.festival ?? ""} ${template.category}`,
              icon: LayoutTemplateIcon,
              run: go(createAdHref({ template: template.id })),
            })),
            text,
          ).slice(0, paletteSearch.perKind)
        : [],
    },
  ].filter((group) => group.commands.length > 0);

  const all = groups.flatMap((group) => group.commands);
  const index = Math.min(active, all.length - 1);
  const optionId = (command: Command) => `${id}-${command.id}`;

  function choose(command: Command | undefined) {
    if (!command) return;
    setCommandPalette(false);
    command.run();
  }

  function move(to: number) {
    const next = (to + all.length) % Math.max(all.length, 1);
    setActive(next);
    document.getElementById(optionId(all[next]))?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    // letters being composed (Hindi and other input methods) use Enter and arrows themselves
    if (event.nativeEvent.isComposing || all.length === 0) return;
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Enter") choose(all[index]);
    else return;
    event.preventDefault();
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-border px-4">
        {searching ? (
          <LoaderCircleIcon
            aria-hidden
            className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        ) : (
          <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        )}
        <input
          autoFocus
          value={query}
          maxLength={paletteSearch.maxChars}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={all[index] && optionId(all[index])}
          aria-autocomplete="list"
          aria-label="Search and commands"
          placeholder="Search ads, products and pages…"
          autoComplete="off"
          spellCheck={false}
          className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div
        id={`${id}-list`}
        role="listbox"
        aria-label="Results"
        className="scroll-py-2 overflow-y-auto overscroll-contain p-2 max-sm:min-h-0 max-sm:shrink sm:max-h-[min(24rem,60dvh)]"
      >
        {groups.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <p aria-hidden className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
              {group.title}
            </p>
            {group.commands.map((command) => {
              const selected = command === all[index];
              return (
                <div
                  key={command.id}
                  id={optionId(command)}
                  role="option"
                  aria-selected={selected}
                  onPointerMove={() => !selected && setActive(all.indexOf(command))}
                  onClick={() => choose(command)}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm touch:min-h-11",
                    selected ? "bg-accent text-foreground" : "text-muted-foreground",
                  )}
                >
                  <command.icon
                    aria-hidden
                    className={cn("size-4 shrink-0", selected && "text-brand-cyan")}
                  />
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.note && (
                    <span className="max-w-32 shrink-0 truncate text-xs text-muted-foreground">
                      {command.note}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p role="status" className={all.length > 0 ? "sr-only" : "px-4 pb-8 text-center text-sm"}>
        {all.length > 0
          ? `${all.length} results`
          : searching
            ? "Searching…"
            : `Nothing found for “${text}”.`}
      </p>
      <div
        aria-hidden
        className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:flex"
      >
        <span className="flex items-center gap-1.5">
          <Kbd keys={["↑", "↓"]} /> choose
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd keys={["Enter"]} /> open
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd keys={["Esc"]} /> close
        </span>
      </div>
    </>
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
