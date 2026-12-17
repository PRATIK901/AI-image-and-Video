import { Suspense } from "react";
import {
  HomeChecklist,
  HomeFestivals,
  HomeHeader,
  HomeQuickStart,
  HomeRecentAds,
  HomeUsage,
} from "@/components/dashboard/home/home-sections";
import { PageContainer } from "@/components/dashboard/page-header";
import { CardGridSkeleton, PanelSkeleton } from "@/components/dashboard/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** /app home: greeting, setup checklist, paste box, recent ads, usage chart, festivals. */
export function AppHome({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  return (
    <PageContainer>
      <div className="space-y-8">
        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading" className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-72" />
            </div>
          }
        >
          <HomeHeader />
        </Suspense>
        <Suspense fallback={<PanelSkeleton className="h-44" />}>
          <HomeChecklist />
        </Suspense>
        <Suspense fallback={<PanelSkeleton className="h-24" />}>
          <HomeQuickStart searchParams={searchParams} />
        </Suspense>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Suspense fallback={<CardGridSkeleton count={4} tall />}>
              <HomeRecentAds />
            </Suspense>
          </div>
          <Suspense fallback={<PanelSkeleton className="h-72" />}>
            <HomeUsage />
          </Suspense>
        </div>
        <Suspense fallback={<CardGridSkeleton count={4} />}>
          <HomeFestivals />
        </Suspense>
      </div>
    </PageContainer>
  );
}
