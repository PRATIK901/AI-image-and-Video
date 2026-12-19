"use client";

import {
  CheckIcon,
  CircleAlertIcon,
  ClapperboardIcon,
  ClockIcon,
  DownloadIcon,
  LoaderCircleIcon,
  MinusIcon,
  RotateCcwIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { appHref } from "@config/app";
import { retryAd, type RetryResult } from "@/app/(dashboard)/app/ads/[adId]/actions";
import { CaptionEditor } from "@/components/ads/caption-editor";
import { MoreVariations } from "@/components/ads/more-variations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { abPackHref } from "@/lib/ab-pack";
import { secondsLeft, variantTimeline, type StageState, type TimelineStage } from "@/lib/ad-plan";
import { readCaptions } from "@/lib/captions";
import { useAdProgress, type AdProgress, type LiveVariant } from "@/lib/use-ad-progress";
import { cn } from "@/lib/utils";
import type { VariationHook } from "@/lib/variations";

// Live status of an ad and its hook variations (/app/ads/<id>). Each ad shows its steps:
// Voice → Presenter (+ B-roll alongside) → Assembly, live from Supabase Realtime, with about how
// long is left. An ad that lost a part shows "Needs retry" and a Retry button (only the failed
// part is made again; its credits were refunded when it failed). A ready ad can have its
// captions edited (the video is put together again, free). Once the main ad is ready, "Make
// more variations" adds new hooks to it; "Download A/B pack" gets every finished video + a CSV.

// A clock for the "about N min left" line: ticks every 15 s, only in the browser (the server
// render shows no estimate, so the page hydrates without a mismatch).
let clockNow = 0;
function subscribeClock(onTick: () => void) {
  const tick = () => {
    clockNow = Date.now();
    onTick();
  };
  tick();
  const id = window.setInterval(tick, 15_000);
  return () => window.clearInterval(id);
}
const useNow = () =>
  useSyncExternalStore(
    subscribeClock,
    () => clockNow,
    () => 0,
  );

function formatLeft(seconds: number) {
  if (seconds < 60) return "Less than a minute left";
  const minutes = Math.round(seconds / 60);
  return `About ${minutes} min left`;
}

const stateText: Record<StageState, string> = {
  waiting: "waiting",
  running: "in progress",
  done: "done",
  failed: "failed",
  off: "off",
};

function StageIcon({ state }: { state: StageState }) {
  const base = "grid size-6 shrink-0 place-items-center rounded-full border";
  if (state === "done") {
    return (
      <span aria-hidden className={cn(base, "border-transparent bg-brand-violet text-white")}>
        <CheckIcon className="size-3.5" />
      </span>
    );
  }
  if (state === "running") {
    return (
      <span aria-hidden className={cn(base, "border-brand-violet")}>
        <LoaderCircleIcon className="size-3.5 animate-spin text-brand-violet motion-reduce:animate-none" />
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span aria-hidden className={cn(base, "border-destructive text-destructive")}>
        <CircleAlertIcon className="size-3.5" />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn(base, "border-border text-muted-foreground")}>
      {state === "off" ? <MinusIcon className="size-3.5" /> : <ClockIcon className="size-3.5" />}
    </span>
  );
}

function Timeline({ stages }: { stages: TimelineStage[] }) {
  return (
    <ol className="space-y-2" aria-label="Steps">
      {stages.map((stage) => (
        <li
          key={stage.id}
          aria-current={stage.state === "running" ? "step" : undefined}
          className={cn(
            "flex items-center gap-2.5 text-sm",
            stage.state === "waiting" || stage.state === "off"
              ? "text-muted-foreground"
              : "text-foreground",
            stage.state === "failed" && "text-destructive",
          )}
        >
          <StageIcon state={stage.state} />
          <span className="flex-1">{stage.label}</span>
          <span className="text-xs text-muted-foreground">{stateText[stage.state]}</span>
        </li>
      ))}
    </ol>
  );
}

function RetryButton({ variantId }: { variantId: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<RetryResult | null>(null);
  const problem = result && "error" in result ? result : null;

  return (
    <div className="space-y-2">
      <Button
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await retryAd(variantId)))}
      >
        {pending ? (
          <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <RotateCcwIcon aria-hidden />
        )}
        Retry
      </Button>
      {problem && (
        <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{problem.error}</p>
          {problem.needsCredits && (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={appHref("billing")} />}
            >
              Get credits
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function VariantCard({
  variant,
  number,
  stages,
  now,
}: {
  variant: LiveVariant;
  number: number;
  stages: TimelineStage[];
  now: number;
}) {
  const failed = variant.status === "failed";
  const ready = variant.status === "ready";
  const left = !ready && !failed && now > 0 ? secondsLeft(stages, variant.tier, now) : null;
  const captions = ready ? readCaptions(variant.captions) : null;

  return (
    <li className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <div className="relative grid aspect-[9/16] max-h-72 w-full place-items-center overflow-hidden rounded-xl bg-surface-elevated">
        <div aria-hidden className="absolute inset-0 bg-brand-gradient opacity-20" />
        <ClapperboardIcon
          aria-hidden
          className={cn(
            "relative size-8 text-white/70",
            !failed && !ready && "animate-pulse motion-reduce:animate-none",
          )}
        />
        <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
          AI
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">
          {/* the number matches the A/B pack's file names (…_hook2_9x16.mp4) */}
          {variant.kind === "original" ? "Main ad (hook 1)" : `Hook variation ${number}`}
        </span>
        {ready && <Badge variant="new">Ready</Badge>}
        {failed && <Badge variant="destructive">Needs retry</Badge>}
        {variant.watermarked && <Badge variant="secondary">Watermarked trial</Badge>}
      </div>
      {variant.hook_text && (
        <p className="line-clamp-2 text-sm text-muted-foreground">“{variant.hook_text}”</p>
      )}

      <Timeline stages={stages} />

      {left !== null && left > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ClockIcon aria-hidden className="size-3.5" />
          {formatLeft(left)} (estimate)
        </p>
      )}
      {failed && (
        <div className="space-y-3">
          <p className="flex items-start gap-1.5 text-sm text-destructive">
            <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {variant.error ?? "Part of this ad didn't work. Its credits were refunded."}
          </p>
          <RetryButton variantId={variant.id} />
        </div>
      )}
      {captions && (
        <CaptionEditor
          key={variant.caption_rerenders}
          variantId={variant.id}
          cues={captions}
          rerendersUsed={variant.caption_rerenders}
        />
      )}
      <p className="text-xs text-muted-foreground capitalize">
        {variant.language} · {variant.tier} · {variant.formats.join(", ")}
      </p>
    </li>
  );
}

export type VariationOptions = {
  savedHooks: VariationHook[];
  pricePerHook: number;
  defaultStyle: VariationHook["style"];
};

export function AdStatus({
  projectId,
  initial,
  brollClips,
  variations,
}: {
  projectId: string;
  initial: AdProgress;
  /** B-roll clips per ad (0 = B-roll off). */
  brollClips: number;
  /** "Make more variations" (null: the ad has no script to add hooks to). */
  variations: VariationOptions | null;
}) {
  const { variants, jobs, renders, live } = useAdProgress(projectId, initial);
  const now = useNow();
  const ready = variants.filter((variant) => variant.status === "ready").length;
  const needsRetry = variants.filter((variant) => variant.status === "failed").length;
  const working = variants.some((variant) =>
    ["queued", "generating", "rendering"].includes(variant.status),
  );
  const main = variants.find((variant) => variant.kind === "original");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" aria-live="polite" className="font-medium">
          {ready} of {variants.length} ready
          {needsRetry > 0 && ` · ${needsRetry} need${needsRetry === 1 ? "s" : ""} a retry`}
        </p>
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <span
            aria-hidden
            className={cn("size-2 rounded-full", live ? "bg-success" : "bg-muted-foreground")}
          />
          {live ? "Live updates on" : "Connecting…"}
        </p>
      </div>
      {working && (
        <p className="text-sm text-muted-foreground">
          The voice-over and B-roll start first, then the presenter, then we put each video
          together. You can leave this page: your ads keep going and wait for you in My ads.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-3">
        {variations && (
          <MoreVariations
            projectId={projectId}
            savedHooks={variations.savedHooks}
            usedTexts={variants.map((variant) => variant.hook_text)}
            adCount={variants.length}
            pricePerHook={variations.pricePerHook}
            defaultStyle={variations.defaultStyle}
            disabledReason={main?.status === "ready" ? null : "Ready once the main ad is finished."}
          />
        )}
        {ready > 0 ? (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={<a href={abPackHref(projectId)} download />}
          >
            <DownloadIcon aria-hidden />
            Download A/B pack
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            <DownloadIcon aria-hidden />
            Download A/B pack
          </Button>
        )}
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {variants.map((variant, index) => (
          <VariantCard
            key={variant.id}
            variant={variant}
            number={index + 1}
            now={now}
            stages={variantTimeline({
              variantId: variant.id,
              jobs,
              renders: renders.filter((task) => task.ad_variant_id === variant.id),
              brollClips,
            })}
          />
        ))}
      </ul>
    </div>
  );
}
