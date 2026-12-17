import { CoinsIcon, LogOutIcon } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser, getWorkspaceSummary } from "@/server/account";

// Right side of the dashboard header: workspace, credit balance, sign out. Inside <Suspense>.
export async function AccountBar() {
  const { user, workspaceId } = await requireOnboardedUser();
  const workspace = await getWorkspaceSummary(workspaceId);
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground md:inline">
        {workspace.name}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1 text-sm font-medium">
        <CoinsIcon aria-hidden className="size-4 text-brand-cyan" />
        {workspace.credits.toLocaleString("en-IN")}
        <span className="sr-only">credits</span>
        <span aria-hidden className="hidden text-muted-foreground sm:inline">
          credits
        </span>
      </span>
      <form action={signOut}>
        <Button type="submit" variant="ghost" size="sm" aria-label={`Sign out ${user.email}`}>
          <LogOutIcon aria-hidden />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </form>
    </div>
  );
}
