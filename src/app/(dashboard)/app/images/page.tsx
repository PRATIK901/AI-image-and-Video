import { ImageIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { appHref, appTitle } from "@config/app";
import { galleryFilters } from "@config/images";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton, PanelSkeleton } from "@/components/dashboard/skeletons";
import { GalleryCard, type GalleryItem } from "@/components/images/gallery-card";
import { GalleryLive } from "@/components/images/gallery-live";
import { ImageSetForm } from "@/components/images/image-set-form";
import { Button } from "@/components/ui/button";
import { publicUrlOrNull } from "@/lib/r2";
import { filterKinds, readGalleryFilter } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { getAppContext, listProducts, listStudioImages } from "@/server/dashboard";
import { getStudioPrices } from "@/server/images";

export const metadata: Metadata = { title: appTitle("images") };

const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function ImageStudio({
  searchParams,
}: {
  searchParams: PageProps<"/app/images">["searchParams"];
}) {
  const params = await searchParams;
  const filter = readGalleryFilter(params.show);
  const before = one(params.before) ?? null;
  const { workspace, credits } = await getAppContext();
  const [products, prices, gallery] = await Promise.all([
    listProducts(workspace.id),
    getStudioPrices(),
    listStudioImages(workspace.id, { kinds: filterKinds[filter], before }),
  ]);

  const items: GalleryItem[] = gallery.items.map((row) => ({
    id: row.id,
    kind: row.kind,
    preset: row.preset,
    aspect: row.aspect,
    status: row.status,
    content_type: row.content_type,
    width: row.width,
    height: row.height,
    duration_seconds: row.duration_seconds,
    url: publicUrlOrNull(row.storage_key),
    error: row.error,
    productId: row.product_id,
    productName: row.products?.name ?? null,
    date: dateText(row.created_at),
  }));
  const last = gallery.items.at(-1);
  const href = (query: Record<string, string>) => {
    const search = new URLSearchParams(query).toString();
    return search ? `${appHref("images")}?${search}` : appHref("images");
  };

  return (
    <div className="space-y-8">
      <ImageSetForm
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          photoUrl: publicUrlOrNull(product.product_images[0]?.storage_key),
        }))}
        price={prices.set}
        credits={credits}
      />

      <section aria-labelledby="gallery-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="gallery-title" className="text-lg font-semibold">
            Gallery
          </h2>
          <nav aria-label="Show" className="flex flex-wrap gap-1.5">
            {galleryFilters.map((item) => (
              <Link
                key={item.id}
                href={href(item.id === "all" ? {} : { show: item.id })}
                aria-current={filter === item.id ? "page" : undefined}
                scroll={false}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  filter === item.id
                    ? "border-primary bg-primary/10"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <GalleryLive
          workspaceId={workspace.id}
          active={items.some((item) => item.status === "generating")}
        />

        {items.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title={before ? "No older items" : "Nothing here yet"}
            description={
              filter === "all"
                ? "Images, edits, creatives and product videos you make show up here."
                : "Nothing of this kind yet."
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {items.map((item) => (
              <li key={item.id}>
                <GalleryCard
                  item={item}
                  prices={{ cutout: prices.cutout, upscale: prices.upscale, video: prices.video }}
                />
              </li>
            ))}
          </ul>
        )}

        {(before || gallery.hasMore) && (
          <div className="flex justify-center gap-2">
            {before && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={href(filter === "all" ? {} : { show: filter })} />}
              >
                Newest
              </Button>
            )}
            {gallery.hasMore && last && (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={href({
                      ...(filter !== "all" && { show: filter }),
                      before: last.created_at,
                    })}
                  />
                }
              >
                Older
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

// /app/images — the image studio: make product image sets, and a gallery of every image,
// edit, ad creative and product video, with their tools.
export default function ImageStudioPage({ searchParams }: PageProps<"/app/images">) {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("images")}
        description="Product photos, ad creatives and short product videos, made with AI."
      />
      <Suspense
        fallback={
          <div className="space-y-8">
            <PanelSkeleton className="h-96" />
            <CardGridSkeleton count={8} />
          </div>
        }
      >
        <ImageStudio searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
