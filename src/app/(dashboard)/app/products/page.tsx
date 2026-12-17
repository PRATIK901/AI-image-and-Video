import { ExternalLinkIcon, PackageIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { formatPrice } from "@config/site";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PasteLinkBox } from "@/components/dashboard/home/paste-link-box";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { getAppContext, listProducts } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("products") };

async function ProductList() {
  const { workspace } = await getAppContext();
  const products = await listProducts(workspace.id);
  if (products.length === 0) {
    return (
      <EmptyState
        icon={PackageIcon}
        title="No products yet"
        description="Paste a product link above and we'll pull in its name, price and photos. Uploading photos yourself is coming soon."
      />
    );
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {products.map((product) => (
        <li key={product.id} className="flex items-center gap-4 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5">
            <PackageIcon aria-hidden className="size-5 text-muted-foreground" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{product.name}</p>
            <p className="text-sm text-muted-foreground">
              {[
                product.category,
                product.price != null && product.currency
                  ? formatPrice(product.price, product.currency === "USD" ? "USD" : "INR", 2)
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || "No details yet"}
            </p>
          </div>
          {product.source_url && (
            <a
              href={product.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
              aria-label={`Open ${product.name} product page (new tab)`}
            >
              <ExternalLinkIcon aria-hidden className="size-4" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function ProductsPage() {
  return (
    <PageContainer>
      <PageHeader title={appTitle("products")} description="The products your ads are about." />
      <div className="space-y-8">
        <PasteLinkBox />
        <Suspense fallback={<ListSkeleton rows={4} />}>
          <ProductList />
        </Suspense>
      </div>
    </PageContainer>
  );
}
