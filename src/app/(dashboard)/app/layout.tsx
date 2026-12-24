import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaPreconnect } from "@/components/ads/media-preconnect";
import { changelog } from "@config/changelog";
import { WhatsNewDialog } from "@/components/beta/whats-new-dialog";
import { LowCreditBanner } from "@/components/billing/low-credit-banner";
import { AnalyticsIdentify } from "@/components/consent/analytics-identify";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { AppTopBar } from "@/components/dashboard/app-top-bar";
import { ConnectionToasts } from "@/components/dashboard/connection-toasts";
import { MobileTabBar } from "@/components/dashboard/mobile-tab-bar";
import { unseenEntries } from "@/lib/beta";
import { indiaToday } from "@/lib/templates";
import { getProfile } from "@/server/account";
import { getAppContext } from "@/server/dashboard";

// The signed-in app is private: keep it out of search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Links this browser's analytics visits to the signed-in person (if they said yes). */
async function Identify() {
  const { user } = await getAppContext();
  return <AnalyticsIdentify userId={user.id} />;
}

/** "Running low on credits" (only shows below the threshold, config/billing.ts). */
async function LowCredits() {
  const { workspace, credits } = await getAppContext();
  return <LowCreditBanner workspaceId={workspace.id} initial={credits} />;
}

/** "What's new": changelog entries this person hasn't seen (none for brand-new accounts). */
async function WhatsNew() {
  const { user } = await getAppContext();
  const profile = await getProfile(user.id);
  if (!profile) return null;
  const joined = indiaToday(new Date(profile.created_at));
  const entries = unseenEntries(changelog, profile.whats_new_seen, joined);
  return entries.length > 0 ? <WhatsNewDialog entries={entries} /> : null;
}

// App shell for /app/*: sidebar (large screens), top bar, page, bottom tab bar (phones).
// The frame is static and shows instantly; user data streams into it. The top bar calls
// getAppContext() → requireOnboardedUser() on every /app page, and pages with user data call it too.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <MediaPreconnect />
      <a
        href="#main"
        className="sr-only rounded-lg bg-surface-elevated px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:ring-3 focus:ring-ring/60"
      >
        Skip to content
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar />
        <Suspense fallback={null}>
          <LowCredits />
        </Suspense>
        <Suspense fallback={null}>
          <Identify />
        </Suspense>
        <Suspense fallback={null}>
          <WhatsNew />
        </Suspense>
        {/* Room at the bottom for the phone tab bar */}
        <main id="main" className="flex-1 pb-24 lg:pb-0">
          {children}
        </main>
      </div>
      <MobileTabBar />
      <ConnectionToasts />
    </div>
  );
}
