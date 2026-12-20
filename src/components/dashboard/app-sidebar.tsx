"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import { appNav } from "@config/app";
import { siteConfig } from "@config/site";
import { isActivePath, navIcons } from "@/components/dashboard/nav-icons";
import { Logo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Remembers "collapsed" in this browser. The server always renders the full sidebar; the saved
// choice is applied right after loading (useSyncExternalStore avoids a hydration mismatch).
const STORAGE_KEY = "app-sidebar-collapsed";
const listeners = new Set<() => void>();
const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => localStorage.getItem(STORAGE_KEY) === "1",
  set(collapsed: boolean) {
    localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    listeners.forEach((listener) => listener());
  },
};

/**
 * Desktop sidebar (large screens). Phones use MobileTabBar instead.
 * The active link comes from the address. On pages with an id in it (e.g. /app/products/<id>)
 * the address is only known per request, so the sidebar first shows without an active link
 * (the Suspense fallback): the rest of the page can still load instantly.
 */
export function AppSidebar() {
  return (
    <Suspense fallback={<SidebarView pathname="" />}>
      <SidebarAtPath />
    </Suspense>
  );
}

function SidebarAtPath() {
  return <SidebarView pathname={usePathname()} />;
}

function SidebarView({ pathname }: { pathname: string }) {
  const collapsed = useSyncExternalStore(store.subscribe, store.get, () => false);

  return (
    <aside
      aria-label="App"
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface/60 backdrop-blur transition-[width] duration-200 anchored-[app-sidebar] motion-reduce:transition-none lg:flex",
        collapsed ? "w-[4.5rem]" : "w-64",
      )}
    >
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "px-5")}>
        <Logo href={siteConfig.auth.app.href} iconOnly={collapsed} />
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {appNav.map((item) => {
            const Icon = navIcons[item.id];
            const active = isActivePath(pathname, item.href);
            const link = (
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-[color,background-color,filter] outline-none focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none touch:h-11",
                  collapsed && "justify-center px-0",
                  item.highlight
                    ? "mb-3 bg-brand-gradient text-primary-foreground shadow-[0_0_24px_-8px_var(--brand-violet)] hover:brightness-110"
                    : active
                      ? "bg-white/[0.07] text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brand-gradient"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )}
              >
                <Icon
                  aria-hidden
                  className="size-[1.1rem] shrink-0 transition-transform group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
            return (
              <li key={item.id}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger render={link} />
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                ) : (
                  link
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("border-t border-border p-3", collapsed && "flex justify-center")}>
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "sm"}
          onClick={() => store.set(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className={cn(!collapsed && "w-full justify-start")}
        >
          {collapsed ? <PanelLeftOpenIcon aria-hidden /> : <PanelLeftCloseIcon aria-hidden />}
          {!collapsed && "Collapse"}
        </Button>
      </div>
    </aside>
  );
}
