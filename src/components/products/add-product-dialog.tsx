"use client";

import {
  ArrowRightIcon,
  InfoIcon,
  LinkIcon,
  LoaderCircleIcon,
  PlusIcon,
  UploadIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { appHref, productHref } from "@config/app";
import { supportedStores } from "@config/products";
import { createProduct, importProduct } from "@/app/(dashboard)/app/products/actions";
import { FieldError } from "@/components/dashboard/form-parts";
import { Uploader } from "@/components/dashboard/uploader";
import {
  ProductDetailsFields,
  type DetailsErrors,
} from "@/components/products/product-details-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { normalizeProductUrl } from "@/lib/product-url";
import {
  productDetailsSchema,
  productErrors,
  type ProductDetailsForm,
} from "@/lib/validation/product";

// "Add product": paste a product link (we read the page), or fill in the details and upload
// photos yourself. When a link can't be read, the manual tab opens with what we found.

type Tab = "link" | "manual";

const Spinner = () => (
  <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
);

export function AddProductDialog({
  workspaceId,
  defaultCurrency,
  label = "Add product",
  variant = "default",
  initialUrl = "",
  defaultOpen = false,
  onAdded,
}: {
  workspaceId: string;
  defaultCurrency: string;
  label?: string;
  variant?: "default" | "outline";
  /** Pre-fills "Paste link" (e.g. a link pasted on the home page). */
  initialUrl?: string;
  /** Opens by itself (the command palette's "Add a product" → ?add=1). */
  defaultOpen?: boolean;
  /** Instead of opening the new product's page (e.g. the create-ad wizard picks it). */
  onAdded?: (productId: string) => void;
}) {
  const router = useRouter();
  const formId = useId();
  const empty: ProductDetailsForm = {
    name: "",
    brand: "",
    description: "",
    price: "",
    currency: defaultCurrency,
    sourceUrl: "",
  };

  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<Tab>("link");
  const [url, setUrl] = useState(initialUrl);
  const [linkError, setLinkError] = useState<string | null>(null);
  // Why we switched to the manual tab after a failed import.
  const [notice, setNotice] = useState<string | null>(null);
  const [details, setDetails] = useState(empty);
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [photoKeys, setPhotoKeys] = useState<string[]>([]);
  const [importing, startImport] = useTransition();
  const [creating, startCreate] = useTransition();
  const busy = importing || creating;

  function reset() {
    setTab("link");
    setUrl(initialUrl);
    setLinkError(null);
    setNotice(null);
    setDetails(empty);
    setErrors({});
    setPhotoKeys([]);
  }

  function opened(product: string, message: string) {
    toast.success(message);
    setOpen(false);
    reset();
    if (onAdded) {
      onAdded(product);
      router.refresh(); // reload the product list
    } else {
      router.push(productHref(product));
    }
  }

  function importLink(event: React.FormEvent) {
    event.preventDefault();
    const normalized = normalizeProductUrl(url);
    if (!normalized) {
      setLinkError("Please paste a valid product link, e.g. yourstore.in/product.");
      return;
    }
    setLinkError(null);
    startImport(async () => {
      const result = await importProduct(normalized);
      if ("productId" in result) {
        opened(result.productId, "Product imported. Check the details and photos.");
      } else if (result.prefill) {
        setDetails(result.prefill);
        setErrors({});
        setNotice(result.error);
        setTab("manual");
      } else {
        setLinkError(result.error);
      }
    });
  }

  function saveManual(event: React.FormEvent) {
    event.preventDefault();
    const parsed = productDetailsSchema.safeParse(details);
    if (!parsed.success) {
      setErrors(productErrors(parsed.error));
      return;
    }
    startCreate(async () => {
      const result = await createProduct(details, photoKeys);
      if ("productId" in result) opened(result.productId, "Product added.");
      else toast.error(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return; // don't lose an import that is still running
        setOpen(next);
        if (next) return;
        reset();
        // take ?add=1 out of the address, so reloading doesn't open it again
        if (defaultOpen) router.replace(appHref("products"), { scroll: false });
      }}
    >
      <DialogTrigger render={<Button variant={variant} />}>
        <PlusIcon aria-hidden />
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a product</DialogTitle>
          <DialogDescription>
            Your ads are made from its name, price, benefits and photos.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList className="w-full">
            <TabsTrigger value="link" disabled={creating}>
              <LinkIcon aria-hidden />
              Paste link
            </TabsTrigger>
            <TabsTrigger value="manual" disabled={importing}>
              <UploadIcon aria-hidden />
              Upload manually
            </TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="pt-3">
            <form onSubmit={importLink} noValidate className="space-y-3">
              <label htmlFor={`${formId}-url`} className="text-sm font-medium">
                Product link
              </label>
              <Input
                id={`${formId}-url`}
                value={url}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="yourstore.in/products/serum"
                disabled={importing}
                onChange={(event) => setUrl(event.target.value)}
                aria-invalid={linkError ? true : undefined}
                aria-describedby={`${formId}-url-hint${linkError ? ` ${formId}-url-error` : ""}`}
              />
              <p id={`${formId}-url-hint`} className="text-sm text-muted-foreground">
                Works best with {supportedStores.slice(0, -1).join(", ")} and{" "}
                {supportedStores.at(-1)} pages. We read the name, price and photos, and write the
                key benefits for you.
              </p>
              <FieldError id={`${formId}-url-error`} message={linkError ?? undefined} />
              <Button type="submit" className="w-full" disabled={importing}>
                {importing ? <Spinner /> : <ArrowRightIcon aria-hidden />}
                {importing ? "Importing…" : "Import product"}
              </Button>
              <p
                role="status"
                aria-live="polite"
                className="text-center text-xs text-muted-foreground"
              >
                {importing &&
                  "Reading the page and copying photos. This can take up to 30 seconds."}
              </p>
            </form>
          </TabsContent>

          <TabsContent value="manual" className="pt-3">
            <form onSubmit={saveManual} noValidate className="space-y-4">
              {notice && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-xl border border-border-strong bg-white/[0.03] p-3 text-sm"
                >
                  <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-cyan" />
                  {notice}
                </p>
              )}
              <ProductDetailsFields
                idPrefix={`${formId}-manual`}
                values={details}
                errors={errors}
                onChange={(field, value) => {
                  setDetails((current) => ({ ...current, [field]: value }));
                  setErrors((current) => ({ ...current, [field]: undefined }));
                }}
              />
              <Uploader
                workspaceId={workspaceId}
                kind="productPhoto"
                multiple
                title="Upload product photos"
                onUploaded={(file) => setPhotoKeys((current) => [...current, file.key])}
                onRemoved={(file) =>
                  setPhotoKeys((current) => current.filter((key) => key !== file.key))
                }
              />
              <Button type="submit" className="w-full" disabled={creating}>
                {creating && <Spinner />}
                Save product
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
