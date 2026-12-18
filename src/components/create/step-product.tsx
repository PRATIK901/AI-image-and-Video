"use client";

import { CheckIcon, LinkIcon, PackageIcon } from "lucide-react";
import Link from "next/link";
import { productHref } from "@config/app";
import type { StepProps } from "@/components/create/wizard-types";
import { AddProductDialog } from "@/components/products/add-product-dialog";
import { cn } from "@/lib/utils";

// Step 1: pick one of your products, or paste a product link / add one by hand (the same
// import as /app/products). A new product is picked at once.

export function StepProduct({ draft, change, data }: StepProps) {
  const pick = (productId: string) =>
    change((current) => ({
      productId,
      // a script is written for one product: a new product needs a new script
      script: current.productId === productId ? current.script : null,
    }));
  const picked = data.products.find((product) => product.id === draft.productId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white">
            <LinkIcon aria-hidden className="size-5" />
          </span>
          <div>
            <p className="font-medium">
              {data.importUrl ? "Import the product you came with" : "New product?"}
            </p>
            <p className="text-sm break-all text-muted-foreground">
              {data.importUrl ||
                "Paste its link: we read the name, price, photos and benefits for you."}
            </p>
          </div>
        </div>
        <AddProductDialog
          workspaceId={data.workspaceId}
          defaultCurrency={data.currency}
          label={data.importUrl ? "Import this product" : "Paste link or add"}
          variant={data.products.length > 0 ? "outline" : "default"}
          initialUrl={data.importUrl}
          onAdded={pick}
        />
      </div>

      {data.products.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border p-10 text-center">
          <PackageIcon aria-hidden className="size-8 text-muted-foreground" />
          <p className="font-medium">No products yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Scripts are written from your product&apos;s name, price, benefits and pain points. Add
            your first one above.
          </p>
        </div>
      ) : (
        <fieldset className="min-w-0 space-y-3">
          <legend className="text-sm font-medium">Or choose one of your products</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.products.map((product) => {
              const selected = product.id === draft.productId;
              return (
                <label
                  key={product.id}
                  className={cn(
                    "group relative cursor-pointer overflow-hidden rounded-2xl border bg-surface transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none",
                    selected
                      ? "border-brand-violet ring-1 ring-brand-violet"
                      : "border-border hover:border-border-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="wizard-product"
                    checked={selected}
                    onChange={() => pick(product.id)}
                    className="sr-only"
                  />
                  <div className="relative aspect-square bg-surface-elevated">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    ) : (
                      <PackageIcon
                        aria-hidden
                        className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-muted-foreground"
                      />
                    )}
                    {selected && (
                      <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-brand-violet text-white">
                        <CheckIcon aria-hidden className="size-4" />
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    {product.brand && (
                      <p className="truncate text-xs text-muted-foreground">{product.brand}</p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {picked && !picked.hasNotes && (
        <p className="text-sm text-muted-foreground">
          Tip: add key benefits and pain points on the{" "}
          <Link href={productHref(picked.id)} className="underline underline-offset-3">
            product page
          </Link>{" "}
          for sharper scripts.
        </p>
      )}
    </div>
  );
}
