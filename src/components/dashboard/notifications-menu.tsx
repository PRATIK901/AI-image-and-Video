"use client";

import { BellIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Bell with a dropdown. There are no notifications yet (they come with ad generation). */
export function NotificationsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Notifications"
        className="grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:bg-white/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 touch:size-11"
      >
        <BellIcon aria-hidden className="size-[1.1rem]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Notifications</div>
        <div className="flex flex-col items-center px-6 py-8 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-white/5">
            <BellIcon aria-hidden className="size-5 text-muted-foreground" />
          </span>
          <p className="mt-3 text-sm font-medium">You&apos;re all caught up</p>
          <p className="mt-1 text-xs text-muted-foreground">
            We&apos;ll let you know here when your ads are ready.
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
