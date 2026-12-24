"use client";

import {
  AlertTriangleIcon,
  ClapperboardIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  FilmIcon,
  LoaderCircleIcon,
  MaximizeIcon,
  PaletteIcon,
  ScissorsIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import Image from "next/image";
import { appHref, createAdHref, creativeHref } from "@config/app";
import { animateOptions, imageTools, type AnimateSeconds } from "@config/images";
import {
  deleteImage,
  makeVideo,
  applyTool,
  type StudioActionResult,
} from "@/app/(dashboard)/app/images/actions";
import { addPhotoFromGallery } from "@/app/(dashboard)/app/products/actions";
import { filterChipClass } from "@/components/dashboard/filter-chip";
import { VideoPlayer } from "@/components/ads/video-player";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { removeOptimistically } from "@/lib/optimistic-removals";
import {
  animateCredits,
  imageDownloadHref,
  studioLabel,
  toolProblem,
  type StudioItem,
  type StudioTool,
} from "@/lib/studio";
import { cn } from "@/lib/utils";

// One gallery item: preview, status, and its actions (download, ad creative, background
// remove, upscale, animate, use as B-roll, delete). Prices come from the models table.

export type GalleryItem = StudioItem & {
  url: string | null;
  error: string | null;
  productId: string | null;
  productName: string | null;
  date: string;
};

export type GalleryPrices = {
  cutout: number | null;
  upscale: number | null;
  video: number | null;
};

type Dialogs = "animate" | "delete" | null;

function report(result: StudioActionResult, success: string, navigate: (href: string) => void) {
  if ("error" in result) {
    toast.error(result.error, {
      ...(result.needsCredits && {
        action: { label: "Get credits", onClick: () => navigate(appHref("billing")) },
      }),
    });
    return false;
  }
  toast.success(success);
  return true;
}

export function GalleryCard({ item, prices }: { item: GalleryItem; prices: GalleryPrices }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [seconds, setSeconds] = useState<AnimateSeconds>(animateOptions.seconds[0]);
  const [pending, startTransition] = useTransition();
  const label = studioLabel(item);
  const ready = item.status === "ready" && item.url;
  const video = item.kind === "video";
  const off = (tool: StudioTool) => toolProblem(item, tool);

  const run = (work: () => Promise<boolean>) =>
    startTransition(async () => {
      if (await work()) router.refresh();
    });

  const tool = (name: "cutout" | "upscale") =>
    run(async () =>
      report(
        await applyTool(item.id, name),
        name === "cutout"
          ? "Removing the background. The new image appears in the gallery."
          : "Upscaling. The bigger image appears in the gallery.",
        router.push,
      ),
    );

  const animate = () =>
    run(async () => {
      const ok = report(
        await makeVideo(item.id, seconds),
        "Making your product video. It takes a few minutes and appears in the gallery.",
        router.push,
      );
      if (ok) setDialog(null);
      return ok;
    });

  // Optimistic: the card goes at once and comes back if the delete fails.
  async function remove() {
    setDialog(null);
    const result = await removeOptimistically(item.id, () => deleteImage(item.id));
    if ("error" in result) toast.error(result.error);
    else toast.success(`${video ? "Video" : "Image"} deleted.`);
  }

  const broll = () =>
    run(async () => {
      const result = await addPhotoFromGallery(item.id);
      if ("error" in result) {
        toast.error(result.error);
        return false;
      }
      toast.success("Added to the product's photos: your next ad's B-roll can use it.", {
        action: {
          label: "Make an ad",
          onClick: () => router.push(createAdHref({ product: result.productId })),
        },
      });
      return false;
    });

  const price = (credits: number | null) => (credits === null ? "off" : `${credits} credits`);

  return (
    <article className="group card-hover overflow-hidden rounded-2xl border border-border bg-surface">
      <div
        className={cn(
          "relative overflow-hidden bg-surface-elevated",
          item.aspect === "9:16"
            ? "aspect-[9/16]"
            : item.aspect === "4:5"
              ? "aspect-[4/5]"
              : "aspect-square",
        )}
      >
        {ready && video ? (
          <VideoPlayer
            src={item.url!}
            muted
            loop
            className="size-full object-cover"
            aria-label={label}
          />
        ) : ready ? (
          // R2 file of any size (studio images are big): resized by next/image
          <Image
            src={item.url!}
            alt={`${label}${item.productName ? ` of ${item.productName}` : ""}`}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className={cn(
              "card-zoom object-cover",
              item.kind === "cutout" &&
                "bg-[conic-gradient(var(--color-muted)_25%,transparent_0_50%,var(--color-muted)_0_75%,transparent_0)] bg-[length:16px_16px] object-contain",
            )}
          />
        ) : item.status === "generating" ? (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground motion-safe:animate-pulse">
            <LoaderCircleIcon aria-hidden className="size-5 motion-safe:animate-spin" />
            {video ? "Making the video…" : "Making…"}
          </div>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-muted-foreground">
            <AlertTriangleIcon aria-hidden className="size-5 text-destructive" />
            <span>{item.error ?? "This didn't work."} Credits were refunded.</span>
          </div>
        )}
      </div>

      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{label}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[item.productName, item.date].filter(Boolean).join(" · ")}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button size="icon-sm" variant="ghost" disabled={pending} />}
            aria-label={`Actions for ${label}`}
          >
            {pending ? (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            ) : (
              <EllipsisVerticalIcon aria-hidden />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            {ready && (
              <DropdownMenuItem
                render={<a href={imageDownloadHref(item.id)} download />}
                onClick={() => toast.info("Your download is starting.")}
              >
                <DownloadIcon aria-hidden />
                Download
              </DropdownMenuItem>
            )}
            {ready && !video && (
              <>
                <DropdownMenuItem render={<Link href={creativeHref(item.id)} />}>
                  <PaletteIcon aria-hidden />
                  Make an ad creative
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={prices.cutout === null || off("cutout") !== null}
                  onClick={() => tool("cutout")}
                >
                  <ScissorsIcon aria-hidden />
                  Remove background · {price(prices.cutout)}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={prices.upscale === null || off("upscale") !== null}
                  onClick={() => tool("upscale")}
                >
                  <MaximizeIcon aria-hidden />
                  Upscale {imageTools.upscale.factor}× · {price(prices.upscale)}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={prices.video === null || off("animate") !== null}
                  onClick={() => setDialog("animate")}
                >
                  <FilmIcon aria-hidden />
                  Animate this image…
                </DropdownMenuItem>
              </>
            )}
            {(ready || item.status === "failed") && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
                  <Trash2Icon aria-hidden />
                  Delete
                </DropdownMenuItem>
              </>
            )}
            {item.status === "generating" && (
              <DropdownMenuItem disabled>
                Being made: actions appear when it&apos;s done
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={dialog === "animate"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Animate this image</DialogTitle>
            <DialogDescription>
              Turn it into a short product video, or use it as B-roll in your ads.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-border p-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <FilmIcon aria-hidden className="size-4" />
                Short product video
              </p>
              <p className="text-xs text-muted-foreground">
                A slow camera move with soft light, no sound. Made in a few minutes, saved in the
                gallery to download or post.
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Video length">
                {animateOptions.seconds.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={seconds === option}
                    onClick={() => setSeconds(option)}
                    className={filterChipClass(seconds === option)}
                  >
                    {option} seconds
                    {prices.video !== null && ` · ${animateCredits(prices.video, option)} credits`}
                  </button>
                ))}
              </div>
              <Button size="sm" onClick={animate} disabled={pending || prices.video === null}>
                {pending && (
                  <LoaderCircleIcon
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                Make the video
              </Button>
            </div>
            <div className="space-y-2 rounded-xl border border-border p-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <ClapperboardIcon aria-hidden className="size-4" />
                B-roll for my ads <span className="font-normal text-muted-foreground">· free</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Adds this image to {item.productName ? `${item.productName}'s` : "the product's"}{" "}
                photos. Ads animate product photos for their B-roll, so your next ad can use it.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={broll}
                disabled={pending || !item.productId || off("broll") !== null}
                title={off("broll") ?? (item.productId ? undefined : "This image has no product.")}
              >
                Use as B-roll
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "delete"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this {video ? "video" : "image"}?</DialogTitle>
            <DialogDescription>
              It&apos;s removed from the gallery and its file is deleted. Images made from it stay.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
