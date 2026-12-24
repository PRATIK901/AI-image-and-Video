import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { appHref } from "@config/app";
import { siteConfig } from "@config/site";
import { CommandPalette, CommandPaletteButton } from "@/components/dashboard/command-palette";
import { CreditPill } from "@/components/dashboard/credit-pill";
import { NotificationsMenu } from "@/components/dashboard/notifications-menu";
import { UserMenu } from "@/components/dashboard/user-menu";
import { WorkspaceSwitcher } from "@/components/dashboard/workspace-switcher";
import { Logo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAppContext } from "@/server/dashboard";

async function TopBarWorkspace() {
  const { workspace, workspaces } = await getAppContext();
  return <WorkspaceSwitcher current={workspace} workspaces={workspaces} />;
}

async function TopBarAccount() {
  const { user, workspace, workspaces, credits } = await getAppContext();
  return (
    <>
      <CommandPalette
        workspaces={workspaces.map(({ id, name }) => ({ id, name }))}
        currentId={workspace.id}
      />
      <CommandPaletteButton />
      <CreditPill workspaceId={workspace.id} initial={credits} />
      <Button
        size="sm"
        nativeButton={false}
        render={<Link href={appHref("billing")} />}
        className="hidden sm:inline-flex"
      >
        <PlusIcon aria-hidden />
        Buy credits
      </Button>
      <NotificationsMenu />
      <UserMenu name={user.name} email={user.email} workspaceId={workspace.id} />
    </>
  );
}

/** Top bar of the app. The frame shows instantly; account parts stream in (they read the session). */
export function AppTopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-xl anchored-[app-top-bar] sm:px-5">
      {/* Left side shrinks (long workspace names get "…") so the bar always fits a phone. */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Logo
          href={siteConfig.auth.app.href}
          iconOnly
          className="hidden shrink-0 sm:inline-flex lg:hidden"
        />
        <Suspense fallback={<Skeleton className="h-10 w-40 max-w-full rounded-lg touch:h-11" />}>
          <TopBarWorkspace />
        </Suspense>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Suspense
          fallback={
            <div className="flex items-center gap-2" aria-busy="true" aria-label="Loading">
              <Skeleton className="hidden h-9 w-28 rounded-full sm:block md:w-36 touch:h-11" />
              <Skeleton className="h-9 w-24 rounded-full touch:h-11" />
              <Skeleton className="hidden h-8 w-28 rounded-md sm:block touch:h-11" />
              <Skeleton className="size-9 rounded-full touch:size-11" />
              <Skeleton className="size-9 rounded-full touch:size-11" />
            </div>
          }
        >
          <TopBarAccount />
        </Suspense>
      </div>
    </header>
  );
}
