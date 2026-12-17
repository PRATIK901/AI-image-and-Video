import { ClapperboardIcon, SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { appHref, appTitle } from "@config/app";
import { AdCard } from "@/components/dashboard/ad-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { Button } from "@/components/ui/button";
import { getAppContext, getRecentAds } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("ads") };

async function AdsGrid() {
  const { workspace } = await getAppContext();
  const ads = await getRecentAds(workspace.id, 48);
  if (ads.length === 0) {
    return (
      <EmptyState
        icon={ClapperboardIcon}
        title="Your ads will live here"
        description="Every ad you make — with its hook variations and languages — shows up here, ready to download."
      >
        <Button nativeButton={false} render={<Link href={appHref("create")} />}>
          <SparklesIcon aria-hidden />
          Create your first ad
        </Button>
      </EmptyState>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {ads.map((ad) => (
        <AdCard key={ad.id} ad={ad} />
      ))}
    </div>
  );
}

export default function AdsPage() {
  return (
    <PageContainer>
      <PageHeader title={appTitle("ads")} description="All ads in this workspace, newest first." />
      <Suspense fallback={<CardGridSkeleton count={8} tall />}>
        <AdsGrid />
      </Suspense>
    </PageContainer>
  );
}
