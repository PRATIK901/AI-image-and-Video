"use client";

import { EllipsisIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { appNav } from "@config/app";
import { setCommandPalette } from "@/components/dashboard/command-palette";
import { isActivePath, navIcons } from "@/components/dashboard/nav-icons";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const main = appNav.filter((item) => item.mobile);
const more = appNav.filter((item) => !item.mobile);

const tabClass =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition-[color,scale] outline-none active:scale-95 motion-reduce:scale-100 motion-reduce:transition-none focus-visible:ring-3 focus-visible:ring-ring/60";

/**
 * Bottom tab bar for phones and tablets: 4 main sections + "More" (opens a sheet).
 * Like the sidebar, it shows without an active tab until the address is known (see AppSidebar).
 */
export function MobileTabBar() {
  return (
    <Suspense fallback={<TabBarView pathname="" />}>
      <TabBarAtPath />
    </Suspense>
  );
}

function TabBarAtPath() {
  return <TabBarView pathname={usePathname()} />;
}

function TabBarView({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const moreActive = more.some((item) => isActivePath(pathname, item.href));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl anchored-[app-tab-bar] lg:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-lg items-stretch gap-1">
        {main.map((item) => {
          const Icon = navIcons[item.id];
          const active = isActivePath(pathname, item.href);
          return (
            <li key={item.id} className="flex flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  tabClass,
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    item.highlight
                      ? "bg-brand-gradient text-primary-foreground"
                      : active && "bg-white/10",
                  )}
                >
                  <Icon aria-hidden className="size-[1.1rem]" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex flex-1">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className={cn(
                tabClass,
                moreActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-12 place-items-center rounded-full",
                  moreActive && "bg-white/10",
                )}
              >
                <EllipsisIcon aria-hidden className="size-[1.1rem]" />
              </span>
              More
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
              <SheetTitle className="px-4 pt-4 font-heading text-lg">More</SheetTitle>
              <ul className="grid gap-1 px-2 pb-2">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setCommandPalette(true);
                    }}
                    className="flex h-12 w-full items-center gap-3 rounded-xl px-3 font-medium outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-ring/60"
                  >
                    <SearchIcon aria-hidden className="size-5 text-muted-foreground" />
                    Search
                  </button>
                </li>
                {more.map((item) => {
                  const Icon = navIcons[item.id];
                  const active = isActivePath(pathname, item.href);
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-12 items-center gap-3 rounded-xl px-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                          active ? "bg-white/[0.07]" : "hover:bg-white/5",
                        )}
                      >
                        <Icon aria-hidden className="size-5 text-muted-foreground" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
