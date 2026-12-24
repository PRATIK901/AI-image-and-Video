"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ImageOffIcon,
  LoaderCircleIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import Image from "next/image";
import { productLimits } from "@config/products";
import { addProductPhoto, saveProduct } from "@/app/(dashboard)/app/products/actions";
import { FieldError, FormSection } from "@/components/dashboard/form-parts";
import { Uploader } from "@/components/dashboard/uploader";
import {
  errorProps,
  fieldIds,
  ProductDetailsFields,
  type DetailsErrors,
} from "@/components/products/product-details-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { productErrors, productSchema, type ProductForm } from "@/lib/validation/product";

// The editable product card: photos (choose which to use, change the order), details, and the
// notes ads are written from (benefits, who it's for, pain points). Photos added here save at
// once; everything else saves with "Save changes".

export type EditorPhoto = { id: string; url: string | null; source: string; selected: boolean };

type ListField = "benefits" | "painPoints";

const sameState = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Benefits / pain points: up to 5 short lines. */
function NotesList({
  idPrefix,
  field,
  label,
  placeholder,
  items,
  error,
  onChange,
}: {
  idPrefix: string;
  field: ListField;
  label: string;
  placeholder: string;
  items: string[];
  error?: string;
  onChange: (items: string[]) => void;
}) {
  const ids = fieldIds(idPrefix, field);
  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">None yet. Add a few short lines.</p>
      )}
      <ol className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            <span aria-hidden className="w-5 shrink-0 text-right text-sm text-muted-foreground">
              {index + 1}.
            </span>
            <label htmlFor={`${ids.input}-${index}`} className="sr-only">
              {label} {index + 1}
            </label>
            <Input
              id={`${ids.input}-${index}`}
              value={item}
              maxLength={productLimits.listItemLength}
              placeholder={placeholder}
              autoComplete="off"
              onChange={(event) =>
                onChange(items.map((old, at) => (at === index ? event.target.value : old)))
              }
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? ids.error : undefined}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              onClick={() => onChange(items.filter((_, at) => at !== index))}
            >
              <XIcon aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      {items.length < productLimits.listItems && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, ""])}>
          <PlusIcon aria-hidden />
          Add {label.toLowerCase()}
        </Button>
      )}
      <FieldError id={ids.error} message={error} />
    </div>
  );
}

export function ProductEditor({
  workspaceId,
  productId,
  initial,
  initialPhotos,
}: {
  workspaceId: string;
  productId: string;
  initial: ProductForm;
  initialPhotos: EditorPhoto[];
}) {
  const formId = useId();
  const [values, setValues] = useState(initial);
  const [photos, setPhotos] = useState(initialPhotos);
  const [saved, setSaved] = useState({ values: initial, photos: initialPhotos });
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [saving, startSaving] = useTransition();
  const dirty = !sameState({ values, photos }, saved);
  const selectedCount = photos.filter((photo) => photo.selected).length;

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof ProductForm>(field: K, value: ProductForm[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function move(index: number, step: -1 | 1) {
    setPhotos((current) => {
      const next = [...current];
      const [photo] = next.splice(index, 1);
      next.splice(index + step, 0, photo);
      return next;
    });
  }

  function toggle(id: string) {
    setPhotos((current) =>
      current.map((photo) => (photo.id === id ? { ...photo, selected: !photo.selected } : photo)),
    );
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const input = {
      ...values,
      imageIds: photos.filter((photo) => photo.selected).map((photo) => photo.id),
    };
    const parsed = productSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(productErrors(parsed.error));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    startSaving(async () => {
      const result = await saveProduct(productId, input);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      // Unticked photos are deleted on the server: drop them here too.
      const kept = photos.filter((photo) => photo.selected);
      setPhotos(kept);
      setSaved({ values, photos: kept });
      toast.success("Product saved.");
    });
  }

  // The first ticked photo is the one ads start from.
  const mainId = photos.find((photo) => photo.selected)?.id;

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <FormSection
        title="Photos"
        description="Tick the photos to use and put the best one first. Unticked photos are deleted when you save."
      >
        {photos.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <ImageOffIcon aria-hidden className="size-4" />
            No photos yet. Upload a few clear photos of the product below.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo, index) => {
              const label = `Photo ${index + 1}`;
              return (
                <li
                  key={photo.id}
                  className={cn(
                    "relative overflow-hidden rounded-xl border bg-white/[0.02] transition-[opacity,border-color] motion-reduce:transition-none",
                    photo.selected ? "border-brand-violet/60" : "border-border opacity-50",
                  )}
                >
                  {photo.url ? (
                    // Product photos from R2, any size: resized by next/image.
                    <Image
                      src={photo.url}
                      alt={label}
                      width={400}
                      height={400}
                      sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
                      className="aspect-square h-auto w-full bg-white/5 object-contain"
                    />
                  ) : (
                    <div className="grid aspect-square place-items-center bg-white/5 text-xs text-muted-foreground">
                      {label}
                    </div>
                  )}
                  <label className="absolute top-2 left-2 flex cursor-pointer items-center gap-1.5 rounded-full bg-background/80 px-2 py-1 text-xs font-medium backdrop-blur has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring touch:min-h-11 touch:px-3">
                    <input
                      type="checkbox"
                      checked={photo.selected}
                      onChange={() => toggle(photo.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4 place-items-center rounded border",
                        photo.selected
                          ? "border-brand-violet bg-brand-violet text-white"
                          : "border-border-strong",
                      )}
                    >
                      {photo.selected && <CheckIcon className="size-3" />}
                    </span>
                    Use<span className="sr-only"> {label.toLowerCase()}</span>
                  </label>
                  {photo.id === mainId && (
                    <Badge className="absolute top-2 right-2 touch:top-15 touch:right-auto touch:left-2">
                      Main photo
                    </Badge>
                  )}
                  <div className="flex items-center justify-between gap-1 border-t border-border p-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      aria-label={`Move ${label.toLowerCase()} earlier`}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowLeftIcon aria-hidden />
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {photo.source === "scraped" ? "From page" : "Uploaded"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === photos.length - 1}
                      aria-label={`Move ${label.toLowerCase()} later`}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowRightIcon aria-hidden />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-sm text-muted-foreground" role="status">
          {selectedCount} of {photos.length} photos used · up to {productLimits.photos} per product.
        </p>
        {photos.length < productLimits.photos && (
          <Uploader
            workspaceId={workspaceId}
            kind="productPhoto"
            multiple
            title="Add photos"
            onUploaded={async (file) => {
              const result = await addProductPhoto(productId, file);
              if ("error" in result) return result;
              const added = { ...result.photo, source: "upload", selected: true };
              setPhotos((current) => [...current, added]);
              // Already saved: it doesn't count as an unsaved change.
              setSaved((current) => ({ ...current, photos: [...current.photos, added] }));
              toast.success("Photo added.", { id: "photo-added" });
            }}
          />
        )}
      </FormSection>

      <FormSection title="Details">
        <ProductDetailsFields
          idPrefix={formId}
          values={values}
          errors={errors}
          onChange={set}
          withDescription={false}
        />
      </FormSection>

      <FormSection
        title="Key benefits"
        description="What the buyer gets, most important first. Ad scripts are written from these. No medical or income claims."
      >
        <NotesList
          idPrefix={formId}
          field="benefits"
          label="Benefit"
          placeholder="Light, non-sticky feel"
          items={values.benefits}
          error={errors.benefits}
          onChange={(items) => set("benefits", items)}
        />
      </FormSection>

      <FormSection title="Who it's for and their problems">
        <div className="space-y-1.5">
          <label htmlFor={fieldIds(formId, "targetCustomer").input} className="text-sm font-medium">
            Target customer
          </label>
          <Input
            id={fieldIds(formId, "targetCustomer").input}
            value={values.targetCustomer}
            maxLength={productLimits.targetCustomer}
            placeholder="Working women in their 20s and 30s who want an easy skincare routine"
            autoComplete="off"
            onChange={(event) => set("targetCustomer", event.target.value)}
            {...errorProps(formId, "targetCustomer", errors)}
          />
          <FieldError
            id={fieldIds(formId, "targetCustomer").error}
            message={errors.targetCustomer}
          />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Pain points</p>
          <NotesList
            idPrefix={formId}
            field="painPoints"
            label="Pain point"
            placeholder="Dull-looking skin after a long day"
            items={values.painPoints}
            error={errors.painPoints}
            onChange={(items) => set("painPoints", items)}
          />
        </div>
      </FormSection>

      <FormSection title="Description">
        <label htmlFor={fieldIds(formId, "description").input} className="sr-only">
          Description
        </label>
        <Textarea
          id={fieldIds(formId, "description").input}
          value={values.description}
          maxLength={productLimits.description}
          rows={8}
          placeholder="What it is, what's in it, how to use it."
          onChange={(event) => set("description", event.target.value)}
          {...errorProps(formId, "description", errors)}
        />
        <FieldError id={fieldIds(formId, "description").error} message={errors.description} />
      </FormSection>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-2xl border border-border-strong bg-background/85 p-3 backdrop-blur-xl lg:bottom-4">
        <p role="status" className="text-sm text-muted-foreground">
          {saving ? "Saving…" : dirty ? "You have unsaved changes." : "All changes saved."}
        </p>
        <Button type="submit" disabled={saving || !dirty}>
          {saving && (
            <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
          )}
          Save changes
        </Button>
      </div>
    </form>
  );
}
