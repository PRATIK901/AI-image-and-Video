import { ClapperboardIcon, SearchXIcon, SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { adLibrary } from "@config/ad-library";
import { appHref, appTitle } from "@config/app";
import { adTiers } from "@config/pricing";
import { scriptLanguages } from "@config/scripts";
import { LibraryCard } from "@/components/ads/library-card";
import { LibraryFilters } from "@/components/ads/library-filters";
import { LibraryLive } from "@/components/ads/library-live";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { RemovableItem } from "@/components/dashboard/removable-item";
import { LibrarySkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { Button } from "@/components/ui/button";
import { adFiltersQuery, isFiltered, readAdFilters } from "@/lib/ad-library";
import { listLibraryAds } from "@/server/ad-library";
import { getAppContext, listProducts } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("ads") };

const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

async function AdsLibrary({
  searchParams,
}: {
  searchParams: PageProps<"/app/ads">["searchParams"];
}) {
  const filters = readAdFilters(await searchParams);
  const { workspace } = await getAppContext();
  const [{ ads, more }, products] = await Promise.all([
    listLibraryAds(workspace.id, filters, new Date()),
    listProducts(workspace.id),
  ]);

  if (ads.length === 0 && !isFiltered(filters)) {
    return (
      <EmptyState
        icon={ClapperboardIcon}
        title="Your ads will live here"
        description="Every ad you make — with its hook variations — shows up here, ready to watch, share and download."
      >
        <Button nativeButton={false} render={<Link href={appHref("create")} />}>
          <SparklesIcon aria-hidden />
          Create your first ad
        </Button>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-5">
      <LibraryFilters
        filters={filters}
        products={products.map((product) => ({ id: product.id, name: product.name }))}
        count={ads.length}
        more={more}
      />
      <LibraryLive workspaceId={workspace.id} active={ads.some((ad) => ad.state === "rendering")} />
      {ads.length === 0 ? (
        <EmptyState
          icon={SearchXIcon}
          title="No ads match"
          description="Try another search, or clear the filters to see every ad."
        >
          <Button variant="outline" nativeButton={false} render={<Link href={appHref("ads")} />}>
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {ads.map((ad) => (
            <RemovableItem key={ad.id} id={ad.id}>
              <LibraryCard
                ad={ad}
                languageName={scriptLanguages.find((item) => item.id === ad.language)?.name ?? null}
                tierName={adTiers.find((item) => item.id === ad.tier)?.label ?? null}
                date={dateText(ad.createdAt)}
              />
            </RemovableItem>
          ))}
        </ul>
      )}
      {more && filters.show < adLibrary.maxShown && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={`${appHref("ads")}?${adFiltersQuery({ ...filters, show: Math.min(adLibrary.maxShown, filters.show + adLibrary.pageSize) })}`}
                scroll={false}
              />
            }
          >
            Show more
          </Button>
        </div>
      )}
    </div>
  );
}

// /app/ads — every ad of the workspace (one card per ad with its hook variations), with
// filters, search and sort in the address. Drafts stay in Create ad.
export default function AdsPage({ searchParams }: PageProps<"/app/ads">) {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("ads")}
        description="Watch, share and download your ads. Hover a card to preview it."
      />
      <Reveal fallback={<LibrarySkeleton />}>
        <AdsLibrary searchParams={searchParams} />
      </Reveal>
    </PageContainer>
  );
}
