import { ArrowLeftIcon, ExternalLinkIcon, SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { appHref, appTitle, createAdHref } from "@config/app";
import { PageContainer } from "@/components/dashboard/page-header";
import { ProductSkeleton } from "@/components/dashboard/skeletons";
import { DeleteProductButton } from "@/components/products/delete-product-button";
import { ProductEditor } from "@/components/products/product-editor";
import { Button } from "@/components/ui/button";
import { publicUrlOrNull } from "@/lib/r2";
import type { ProductForm } from "@/lib/validation/product";
import { getAppContext, getProduct, type ProductRow } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("products") };

/** A saved product as form values (all text). */
function toFormValues(product: ProductRow, fallbackCurrency: string): ProductForm {
  return {
    name: product.name,
    brand: product.brand ?? "",
    description: product.description ?? "",
    price: product.price === null ? "" : String(product.price),
    currency: product.currency ?? fallbackCurrency,
    sourceUrl: product.source_url ?? "",
    benefits: product.benefits,
    targetCustomer: product.target_customer ?? "",
    painPoints: product.pain_points,
  };
}

async function ProductContent({
  params,
}: {
  params: PageProps<"/app/products/[productId]">["params"];
}) {
  const { productId } = await params;
  const { workspace } = await getAppContext();
  const product = await getProduct(workspace.id, productId);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            {product.name}
          </h1>
          {product.source_url && (
            <a
              href={product.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <span className="truncate">{new URL(product.source_url).hostname}</span>
              <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
              <span className="sr-only">(opens the product page in a new tab)</span>
            </a>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <DeleteProductButton productId={product.id} productName={product.name} />
          <Button
            nativeButton={false}
            render={<Link href={createAdHref({ product: product.id })} />}
            size="sm"
          >
            <SparklesIcon aria-hidden />
            Write ad script
          </Button>
        </div>
      </div>

      <ProductEditor
        key={product.id}
        workspaceId={workspace.id}
        productId={product.id}
        initial={toFormValues(product, workspace.currency)}
        initialPhotos={product.product_images.map((photo) => ({
          id: photo.id,
          url: publicUrlOrNull(photo.storage_key),
          source: photo.source,
          selected: true,
        }))}
      />
    </div>
  );
}

// /app/products/<id> — the editable product card.
export default function ProductPage({ params }: PageProps<"/app/products/[productId]">) {
  return (
    <PageContainer>
      <Link
        href={appHref("products")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        All products
      </Link>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </PageContainer>
  );
}
