import type { Metadata } from "next";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { AppTopBar } from "@/components/dashboard/app-top-bar";
import { MobileTabBar } from "@/components/dashboard/mobile-tab-bar";

// The signed-in app is private: keep it out of search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// App shell for /app/*: sidebar (large screens), top bar, page, bottom tab bar (phones).
// The frame is static and shows instantly; user data streams into it. The top bar calls
// getAppContext() → requireOnboardedUser() on every /app page, and pages with user data call it too.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only rounded-lg bg-surface-elevated px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:ring-3 focus:ring-ring/60"
      >
        Skip to content
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar />
        {/* Room at the bottom for the phone tab bar */}
        <main id="main" className="flex-1 pb-24 lg:pb-0">
          {children}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
