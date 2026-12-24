import { PackageIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Image from "next/image";
import { appTitle, productHref } from "@config/app";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { RemovableItem } from "@/components/dashboard/removable-item";
import { ProductListSkeleton } from "@/components/dashboard/skeletons";
import { goDeeper, Reveal } from "@/components/motion/page-transition";
import { AddProductDialog } from "@/components/products/add-product-dialog";
import { Button } from "@/components/ui/button";
import { formatProductPrice } from "@/lib/products";
import { publicUrlOrNull } from "@/lib/r2";
import { getAppContext, listProducts } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("products") };

/** "Add product" for the header (needs the workspace, so it loads inside <Suspense>). */
async function AddProductButton({
  searchParams,
}: {
  searchParams: PageProps<"/app/products">["searchParams"];
}) {
  const { add } = await searchParams;
  const { workspace } = await getAppContext();
  return (
    <AddProductDialog
      key={add ? "open" : "closed"}
      workspaceId={workspace.id}
      defaultCurrency={workspace.currency}
      defaultOpen={Boolean(add)}
    />
  );
}

async function ProductList() {
  const { workspace } = await getAppContext();
  const products = await listProducts(workspace.id);
  if (products.length === 0) {
    return (
      <EmptyState
        icon={PackageIcon}
        title="No products yet"
        description="Paste a product link and we'll bring in its name, price, photos and key benefits. Or add the details and photos yourself."
      >
        <AddProductDialog
          workspaceId={workspace.id}
          defaultCurrency={workspace.currency}
          label="Add your first product"
        />
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => {
        const photo = publicUrlOrNull(product.product_images[0]?.storage_key);
        const price = formatProductPrice(product.price, product.currency);
        return (
          <RemovableItem key={product.id} id={product.id}>
            <Link
              href={productHref(product.id)}
              transitionTypes={goDeeper}
              className="group flex h-full card-hover gap-4 rounded-2xl border border-border bg-surface p-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {photo ? (
                // Product photo from R2, resized by next/image (R2 is allowed in next.config.ts).
                <Image
                  src={photo}
                  alt=""
                  width={80}
                  height={80}
                  className="size-20 shrink-0 rounded-xl bg-white/5 object-contain"
                />
              ) : (
                <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-white/5">
                  <PackageIcon aria-hidden className="size-6 text-muted-foreground" />
                </span>
              )}
              <div className="min-w-0 flex-1 py-1">
                <p className="line-clamp-2 font-medium group-hover:text-foreground">
                  {product.name}
                </p>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {[product.brand, price].filter(Boolean).join(" · ") || "No price yet"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {product.benefits.length > 0
                    ? `${product.benefits.length} key benefit${product.benefits.length === 1 ? "" : "s"}`
                    : "No benefits yet"}
                </p>
              </div>
            </Link>
          </RemovableItem>
        );
      })}
    </ul>
  );
}

export default function ProductsPage({ searchParams }: PageProps<"/app/products">) {
  return (
    <PageContainer>
      <PageHeader title={appTitle("products")} description="The products your ads are about.">
        <Suspense
          fallback={
            <Button disabled>
              <PlusIcon aria-hidden />
              Add product
            </Button>
          }
        >
          <AddProductButton searchParams={searchParams} />
        </Suspense>
      </PageHeader>
      <Reveal fallback={<ProductListSkeleton />}>
        <ProductList />
      </Reveal>
    </PageContainer>
  );
}
