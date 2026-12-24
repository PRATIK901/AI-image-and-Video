"use client";

import {
  CoinsIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MessageSquareIcon,
  SettingsIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { appHref } from "@config/app";
import { siteConfig } from "@config/site";
import { signOut } from "@/app/(auth)/actions";
import { FeedbackDialog } from "@/components/beta/feedback-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Round avatar with the user's initials and a menu: settings, billing, what's new, feedback,
 * help, sign out.
 */
export function UserMenu({
  name,
  email,
  workspaceId,
}: {
  name: string;
  email: string;
  workspaceId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const initials =
    (name || email)
      .split(/[\s@.]+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Account menu for ${name || email}`}
          className="grid size-9 place-items-center rounded-full bg-surface-elevated text-xs font-bold ring-1 ring-border-strong outline-none hover:ring-brand-violet/60 focus-visible:ring-3 focus-visible:ring-ring/60 touch:size-11"
        >
          {initials}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="py-2">
              <span className="block truncate text-sm font-medium text-foreground">
                {name || "Your account"}
              </span>
              <span className="block truncate font-normal">{email}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href={appHref("settings")} />}>
            <SettingsIcon aria-hidden />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={appHref("billing")} />}>
            <CoinsIcon aria-hidden />
            Billing & credits
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={siteConfig.links.changelog.href} />}>
            <SparklesIcon aria-hidden />
            What&apos;s new
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setFeedbackOpen(true)}>
            <MessageSquareIcon aria-hidden />
            Send feedback
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={siteConfig.links.contact.href} />}>
            <LifeBuoyIcon aria-hidden />
            Help & support
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending}
            onClick={() => startTransition(() => signOut())}
          >
            <LogOutIcon aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        workspaceId={workspaceId}
      />
    </>
  );
}
