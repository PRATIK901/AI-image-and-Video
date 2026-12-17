import { Suspense } from "react";
import { AccountBar } from "@/components/dashboard/account-bar";
import { Logo } from "@/components/marketing/logo";
import { Skeleton } from "@/components/ui/skeleton";

// Layout for the signed-in app (/app/*). The header frame shows instantly; the account part
// (session, credits) streams in. Each page checks the user itself (requireOnboardedUser).
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border glass">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <Suspense fallback={<Skeleton className="h-8 w-44 rounded-full" />}>
            <AccountBar />
          </Suspense>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
