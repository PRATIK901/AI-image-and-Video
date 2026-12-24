"use client";

import { DownloadIcon, LoaderCircleIcon, SaveIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { appHref } from "@config/app";
import {
  badgeIdeas,
  creativeFormats,
  creativeLimits,
  imageShapeIds,
  type ImageShape,
} from "@config/images";
import { saveCreativeImage } from "@/app/(dashboard)/app/images/actions";
import { uploadToR2 } from "@/components/dashboard/uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { fileSlug } from "@/lib/ab-pack";
import { withAiMetadata } from "@/lib/ai-metadata";
import {
  defaultLayers,
  drawCreative,
  exportSize,
  layerOrder,
  type CreativeAssets,
  type CreativeLayerId,
  type CreativeState,
  type LayerBox,
} from "@/lib/creative-canvas";
import { cn } from "@/lib/utils";

// The ad creative maker (/app/images/<id>): headline, sub line, badge, CTA button and logo
// over a gallery image, in the brand kit's colours and font. Drag a part to move it (or pick it
// and use the arrow keys); drag the picture to change the crop. Exports PNG at 1080 px wide in
// 1:1, 4:5 and 9:16, with an "AI-generated" label on the picture and a note inside the file.
// Images come straight from R2, which needs the bucket's CORS policy to allow GET.

export type EditorBrand = {
  colors: { primary: string; secondary: string; accent: string; light: string; dark: string };
  /** CSS font family of the brand kit's font. */
  font: string;
  logoUrl: string | null;
  cta: string;
};

export type EditorImage = {
  id: string;
  url: string;
  productName: string | null;
  shape: ImageShape;
};

const labels: Record<CreativeLayerId, string> = {
  headline: "Headline",
  subline: "Offer / sub line",
  badge: "Badge",
  cta: "Button",
  logo: "Logo",
};

const limits: Partial<Record<CreativeLayerId, number>> = {
  headline: creativeLimits.headline,
  subline: creativeLimits.subline,
  badge: creativeLimits.badge,
  cta: creativeLimits.cta,
};

/** Loads an image for drawing on a canvas (CORS, so the canvas can still be exported). */
function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Couldn't load ${url}`));
    // a separate cache entry from the gallery's picture (loaded without CORS)
    image.src = `${url}${url.includes("?") ? "&" : "?"}canvas=1`;
  });
}

/** The canvas as PNG bytes with the AI-generated note inside. */
async function pngOf(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Couldn't export the image.");
  const bytes = withAiMetadata(
    new Uint8Array(await blob.arrayBuffer()),
    "AI-generated image (ad creative)",
  );
  return new Uint8Array(bytes);
}

function download(bytes: Uint8Array<ArrayBuffer>, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function CreativeEditor({
  workspaceId,
  image,
  brand,
}: {
  workspaceId: string;
  image: EditorImage;
  brand: EditorBrand;
}) {
  const id = useId();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<LayerBox[]>([]);
  const drag = useRef<{ id: CreativeLayerId | "image"; lastX: number; lastY: number } | null>(null);
  const [assets, setAssets] = useState<CreativeAssets | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CreativeLayerId>("headline");
  const [saving, startSaving] = useTransition();
  const [state, setState] = useState<CreativeState>(() => {
    const layers = defaultLayers(brand.colors);
    layers.headline.text = image.productName ?? "";
    layers.cta.text = brand.cta;
    layers.logo.on = Boolean(brand.logoUrl);
    return { shape: image.shape, focus: { x: 0.5, y: 0.5 }, layers };
  });

  // load the picture, the logo and the font once
  useEffect(() => {
    let stopped = false;
    (async () => {
      try {
        const [picture, logo] = await Promise.all([
          loadImage(image.url),
          brand.logoUrl ? loadImage(brand.logoUrl).catch(() => null) : null,
          document.fonts.load(`800 40px ${brand.font}`).catch(() => []),
        ]);
        if (!stopped) setAssets({ image: picture, logo, font: brand.font });
      } catch {
        if (!stopped) {
          setLoadError(
            "Couldn't load the image for editing. If this keeps happening, the storage bucket's CORS policy must allow GET from this site (see DOCUMENTATION.md → File storage setup).",
          );
        }
      }
    })();
    return () => {
      stopped = true;
    };
  }, [image.url, brand.logoUrl, brand.font]);

  // draw on every change
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !assets) return;
    const size = exportSize(state.shape);
    canvas.width = size.width;
    canvas.height = size.height;
    boxes.current = drawCreative(ctx, state, assets);
  }, [assets, state]);

  const setLayer = useCallback(
    (layer: CreativeLayerId, patch: Partial<CreativeState["layers"][CreativeLayerId]>) =>
      setState((current) => ({
        ...current,
        layers: { ...current.layers, [layer]: { ...current.layers[layer], ...patch } },
      })),
    [],
  );

  /** Pointer position in canvas pixels. */
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const { x, y } = point(event);
    const hit = [...boxes.current]
      .reverse()
      .find((box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);
    if (hit) setSelected(hit.id);
    drag.current = { id: hit?.id ?? "image", lastX: x, lastY: y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !assets) return;
    const canvas = event.currentTarget;
    const { x, y } = point(event);
    const dx = x - drag.current.lastX;
    const dy = y - drag.current.lastY;
    drag.current.lastX = x;
    drag.current.lastY = y;
    const target = drag.current.id;
    setState((current) => {
      if (target === "image") {
        // moving the picture right shows more of its left side
        const scale = Math.max(
          canvas.width / assets.image.width,
          canvas.height / assets.image.height,
        );
        const spareX = assets.image.width * scale - canvas.width;
        const spareY = assets.image.height * scale - canvas.height;
        return {
          ...current,
          focus: {
            x: spareX > 0 ? Math.min(1, Math.max(0, current.focus.x - dx / spareX)) : 0.5,
            y: spareY > 0 ? Math.min(1, Math.max(0, current.focus.y - dy / spareY)) : 0.5,
          },
        };
      }
      const layer = current.layers[target];
      return {
        ...current,
        layers: {
          ...current.layers,
          [target]: {
            ...layer,
            x: Math.min(1, Math.max(0, layer.x + dx / canvas.width)),
            y: Math.min(1, Math.max(0, layer.y + dy / canvas.height)),
          },
        },
      };
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const layer = state.layers[selected];
    setLayer(selected, {
      x: Math.min(1, Math.max(0, layer.x + move[0])),
      y: Math.min(1, Math.max(0, layer.y + move[1])),
    });
  }

  const baseName = `${fileSlug(image.productName ?? "creative")}_creative`;

  /** Draws the current layout at a format's size, off screen. */
  async function render(shape: ImageShape) {
    if (!assets) throw new Error("Not loaded yet.");
    const canvas = document.createElement("canvas");
    const size = exportSize(shape);
    canvas.width = size.width;
    canvas.height = size.height;
    drawCreative(canvas.getContext("2d")!, { ...state, shape }, assets);
    return pngOf(canvas);
  }

  async function exportShapes(shapes: readonly ImageShape[]) {
    try {
      for (const shape of shapes) {
        download(await render(shape), `${baseName}_${shape.replace(":", "x")}.png`);
      }
      toast.success(shapes.length === 1 ? "Image downloaded." : "Images downloaded.");
    } catch {
      toast.error("Couldn't export the image. Please reload and try again.");
    }
  }

  function save() {
    startSaving(async () => {
      try {
        const bytes = await render(state.shape);
        const file = new File([bytes], `${baseName}.png`, { type: "image/png" });
        const uploaded = await uploadToR2(workspaceId, "creative", file);
        const texts = Object.fromEntries(
          (["headline", "subline", "badge", "cta"] as const)
            .filter((layer) => state.layers[layer].on)
            .map((layer) => [layer, state.layers[layer].text]),
        );
        const result = await saveCreativeImage({
          sourceImageId: image.id,
          key: uploaded.key,
          shape: state.shape,
          texts,
        });
        if ("error" in result) toast.error(result.error);
        else
          toast.success("Saved to the gallery.", {
            action: {
              label: "Open gallery",
              onClick: () => router.push(`${appHref("images")}?show=creative`),
            },
          });
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : "Couldn't save. Please try again.");
      }
    });
  }

  const swatches = [
    brand.colors.light,
    brand.colors.dark,
    brand.colors.primary,
    brand.colors.secondary,
    brand.colors.accent,
  ];
  const layer = state.layers[selected];
  const format = creativeFormats[state.shape];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Format">
          {imageShapeIds.map((shape) => (
            <button
              key={shape}
              type="button"
              aria-pressed={state.shape === shape}
              onClick={() => setState((current) => ({ ...current, shape }))}
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:min-h-11 touch:min-w-11 touch:justify-center",
                state.shape === shape ? "border-primary bg-primary/10" : "border-border",
              )}
            >
              {creativeFormats[shape].label}
            </button>
          ))}
        </div>
        <div className="flex justify-center rounded-2xl bg-surface p-3">
          {loadError ? (
            <p role="alert" className="max-w-md p-6 text-center text-sm text-muted-foreground">
              {loadError}
            </p>
          ) : (
            <canvas
              ref={canvasRef}
              tabIndex={0}
              role="img"
              aria-label={`Ad creative preview, ${format.label}. Drag a part to move it, or use the arrow keys to move the selected part (${labels[selected]}).`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={onKeyDown}
              className={cn(
                "max-h-[70dvh] w-auto max-w-full touch-none rounded-lg shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                !assets && "animate-pulse bg-muted motion-reduce:animate-none",
              )}
              style={{ aspectRatio: `${format.width} / ${format.height}` }}
            />
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Drag the words, badge, button or logo to move them; drag the picture to change the crop.
          The small &ldquo;AI-generated&rdquo; label always stays on.
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Part to edit">
          {layerOrder.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={selected === item}
              onClick={() => setSelected(item)}
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:min-h-11 touch:min-w-11 touch:justify-center",
                selected === item ? "border-primary bg-primary/10" : "border-border",
                !state.layers[item].on && "text-muted-foreground",
              )}
            >
              {labels[item]}
            </button>
          ))}
        </div>

        <div className="space-y-4 rounded-2xl glass p-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${id}-on`} className="text-sm font-medium">
              Show {labels[selected].toLowerCase()}
            </label>
            <Switch
              id={`${id}-on`}
              checked={layer.on}
              disabled={selected === "logo" && !brand.logoUrl}
              onCheckedChange={(on) => setLayer(selected, { on })}
            />
          </div>
          {selected === "logo" && !brand.logoUrl && (
            <p className="text-sm text-muted-foreground">
              Add a logo to your{" "}
              <Link href={appHref("brandKit")} className="underline">
                brand kit
              </Link>{" "}
              to use it here.
            </p>
          )}

          {selected !== "logo" && (
            <div className="space-y-1.5">
              <label htmlFor={`${id}-text`} className="text-sm font-medium">
                Text
              </label>
              <Input
                id={`${id}-text`}
                value={layer.text}
                maxLength={limits[selected]}
                onChange={(event) => setLayer(selected, { text: event.target.value, on: true })}
                placeholder={
                  selected === "subline"
                    ? "e.g. Flat 20% off this Diwali"
                    : selected === "badge"
                      ? "e.g. 20% OFF"
                      : undefined
                }
              />
              {selected === "badge" && (
                <div className="flex flex-wrap gap-1.5">
                  {badgeIdeas.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setLayer("badge", { text: idea, on: true })}
                      className="rounded-full border border-border px-2 py-0.5 text-xs hover:bg-surface"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              )}
              {(selected === "subline" || selected === "badge") && (
                <p className="text-xs text-muted-foreground">
                  Only offers you really run: no made-up discounts or claims.
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium" id={`${id}-size`}>
              Size
            </p>
            <Slider
              value={[layer.size]}
              min={0.5}
              max={2}
              step={0.05}
              thumbLabel={`${labels[selected]} size`}
              onValueChange={(value) =>
                setLayer(selected, { size: Array.isArray(value) ? (value[0] ?? 1) : value })
              }
            />
          </div>

          {selected !== "logo" && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                {selected === "badge" || selected === "cta" ? "Fill colour" : "Text colour"}
              </legend>
              <div className="flex flex-wrap gap-2">
                {swatches.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    aria-pressed={layer.color === color}
                    onClick={() => setLayer(selected, { color })}
                    className={cn(
                      "size-8 rounded-full border border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:size-11",
                      layer.color === color &&
                        "ring-2 ring-primary ring-offset-2 ring-offset-background",
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </fieldset>
          )}
        </div>

        <div className="space-y-2">
          <Button className="w-full" onClick={() => exportShapes([state.shape])} disabled={!assets}>
            <DownloadIcon aria-hidden />
            Download PNG ({state.shape})
          </Button>
          <Button
            className="w-full"
            variant="outline"
            onClick={() => exportShapes(imageShapeIds)}
            disabled={!assets}
          >
            <DownloadIcon aria-hidden />
            Download all 3 sizes
          </Button>
          <Button className="w-full" variant="outline" onClick={save} disabled={!assets || saving}>
            {saving ? (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            ) : (
              <SaveIcon aria-hidden />
            )}
            Save to gallery
          </Button>
          <p className="text-xs text-muted-foreground">
            PNG, {format.width}×{format.height} px. Free: no credits.
          </p>
        </div>
      </div>
    </div>
  );
}
