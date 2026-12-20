import {
  HomeChecklist,
  HomeFestivals,
  HomeHeader,
  HomeQuickStart,
  HomeRecentAds,
  HomeUsage,
} from "@/components/dashboard/home/home-sections";
import { PageContainer } from "@/components/dashboard/page-header";
import {
  HomeHeaderSkeleton,
  PasteLinkSkeleton,
  RecentAdsSkeleton,
  TemplateRowSkeleton,
  UsageSkeleton,
} from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";

/** /app home: greeting, setup checklist, paste box, recent ads, usage chart, festivals. */
export function AppHome({ searchParams }: { searchParams: PageProps<"/app">["searchParams"] }) {
  return (
    <PageContainer>
      <div className="space-y-8">
        <Reveal fallback={<HomeHeaderSkeleton />}>
          <HomeHeader />
        </Reveal>
        {/* No placeholder: once set up, people have no checklist and the page would jump. */}
        <Reveal fallback={null}>
          <HomeChecklist />
        </Reveal>
        <Reveal fallback={<PasteLinkSkeleton />}>
          <HomeQuickStart searchParams={searchParams} />
        </Reveal>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Reveal fallback={<RecentAdsSkeleton />}>
              <HomeRecentAds />
            </Reveal>
          </div>
          <Reveal fallback={<UsageSkeleton />}>
            <HomeUsage />
          </Reveal>
        </div>
        <Reveal fallback={<TemplateRowSkeleton />}>
          <HomeFestivals />
        </Reveal>
      </div>
    </PageContainer>
  );
}
