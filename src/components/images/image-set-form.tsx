"use client";

import { CheckIcon, ImagePlusIcon, LoaderCircleIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { appHref, productHref } from "@config/app";
import {
  imagePresets,
  imageSet,
  imageShapeIds,
  imageShapes,
  type ImagePresetId,
  type ImageShape,
} from "@config/images";
import { makeImageSet } from "@/app/(dashboard)/app/images/actions";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// "Make product images": product → 1–4 scenes → shape → optional notes → a set of 4 images
// (one price for the set). The product's photos are the AI's reference.

export type SetProduct = { id: string; name: string; photoUrl: string | null };

export function ImageSetForm({
  products,
  price,
  credits,
}: {
  products: SetProduct[];
  /** The set's price; null = the image model is switched off. */
  price: number | null;
  credits: number;
}) {
  const id = useId();
  const router = useRouter();
  const [productId, setProductId] = useState(products.find((item) => item.photoUrl)?.id ?? "");
  const [presets, setPresets] = useState<ImagePresetId[]>(["studio-white"]);
  const [shape, setShape] = useState<ImageShape>("1:1");
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();

  const product = products.find((item) => item.id === productId) ?? null;
  const full = presets.length >= imageSet.maxPresets;
  const short = price !== null && credits < price;

  const toggle = (preset: ImagePresetId) =>
    setPresets((current) =>
      current.includes(preset)
        ? current.filter((item) => item !== preset)
        : current.length < imageSet.maxPresets
          ? [...current, preset]
          : current,
    );

  const problem =
    price === null
      ? "Product images are switched off right now."
      : !product
        ? "Pick a product."
        : !product.photoUrl
          ? "This product has no photo yet."
          : presets.length === 0
            ? "Pick at least one scene."
            : short
              ? `You need ${price} credits (you have ${credits}).`
              : null;

  function submit() {
    if (problem || !product) return;
    startTransition(async () => {
      const result = await makeImageSet({ productId: product.id, presets, shape, notes });
      if ("error" in result) {
        toast.error(result.error, {
          ...(result.needsCredits && {
            action: { label: "Get credits", onClick: () => router.push(appHref("billing")) },
          }),
        });
        return;
      }
      toast.success(
        result.started === imageSet.size
          ? `Making ${imageSet.size} images. They appear in the gallery below in about a minute.`
          : `Only ${result.started} of ${imageSet.size} images could start (credits ran out).`,
      );
      setNotes("");
    });
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl glass p-5 text-sm text-muted-foreground">
        Add a product with a photo first: the AI uses your photo to make the images.{" "}
        <Link href={appHref("products")} className="font-medium text-foreground underline">
          Add a product
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-5 rounded-2xl glass p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={`${id}-title`} className="text-lg font-semibold">
            Make product images
          </h2>
          <p className="text-sm text-muted-foreground">
            {imageSet.size} images from your product photo, in the scenes you pick. Labelled as
            AI-generated.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <p id={`${id}-product`} className="text-sm font-medium">
            Product
          </p>
          <Select
            items={products.map((item) => ({ value: item.id, label: item.name }))}
            value={productId}
            onValueChange={(value) => value && setProductId(value)}
            disabled={pending}
          >
            <SelectTrigger className="w-full" aria-labelledby={`${id}-product`}>
              <SelectValue placeholder="Pick a product" />
            </SelectTrigger>
            <SelectContent>
              {products.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                  {!item.photoUrl && " (no photo)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {product && !product.photoUrl && (
            <p className="text-sm text-muted-foreground">
              <Link href={productHref(product.id)} className="underline">
                Add a photo
              </Link>{" "}
              to this product first.
            </p>
          )}
        </div>
        {product?.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- R2 file, any size
          <img
            src={product.photoUrl}
            alt={`${product.name} (reference photo)`}
            className="size-20 rounded-xl border border-border object-cover"
          />
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">
          Scenes{" "}
          <span className="font-normal text-muted-foreground">
            (up to {imageSet.maxPresets}; the {imageSet.size} images are shared between them)
          </span>
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {imagePresets.map((preset) => {
            const on = presets.includes(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={on}
                disabled={pending || (!on && full)}
                onClick={() => toggle(preset.id)}
                className={cn(
                  "relative rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
                  on ? "border-primary bg-primary/10" : "border-border hover:bg-surface",
                )}
              >
                <span className="block text-sm font-medium">{preset.label}</span>
                <span className="block text-xs text-muted-foreground">{preset.description}</span>
                {on && (
                  <CheckIcon aria-hidden className="absolute top-2 right-2 size-4 text-primary" />
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Shape</legend>
        <div className="flex flex-wrap gap-2">
          {imageShapeIds.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={shape === item}
              disabled={pending}
              onClick={() => setShape(item)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                shape === item ? "border-primary bg-primary/10" : "border-border hover:bg-surface",
              )}
            >
              {imageShapes[item].label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-notes`} className="text-sm font-medium">
          Notes <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Textarea
          id={`${id}-notes`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={imageSet.notesMaxChars}
          rows={2}
          placeholder="e.g. pastel pink tones, a marble table"
          disabled={pending}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {problem ?? `${imageSet.size} images · ${price} credits`}
        </p>
        <div className="flex gap-2">
          {short && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={appHref("billing")} />}
            >
              Get credits
            </Button>
          )}
          <Button onClick={submit} disabled={pending || problem !== null}>
            {pending ? (
              <LoaderCircleIcon aria-hidden className="animate-spin" />
            ) : (
              <SparklesIcon aria-hidden />
            )}
            Make {imageSet.size} images
          </Button>
        </div>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ImagePlusIcon aria-hidden className="size-3.5" />
        Tip: the &ldquo;Ad banner&rdquo; scene leaves room for your headline in the creative maker.
      </p>
    </section>
  );
}
