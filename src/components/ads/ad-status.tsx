"use client";

import {
  CheckIcon,
  CircleAlertIcon,
  ClapperboardIcon,
  ClockIcon,
  DownloadIcon,
  LoaderCircleIcon,
  MinusIcon,
  PlayIcon,
  RotateCcwIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { appHref } from "@config/app";
import { retryAd, type RetryResult } from "@/app/(dashboard)/app/ads/[adId]/actions";
import { AdPlayer, type PlayerItem } from "@/components/ads/ad-player";
import { CaptionEditor } from "@/components/ads/caption-editor";
import { MoreVariations } from "@/components/ads/more-variations";
import { TranslateAd, type TranslationOptions } from "@/components/ads/translate-ad";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { abPackHref, videoDownloadHref } from "@/lib/ab-pack";
import { secondsLeft, variantTimeline, type StageState, type TimelineStage } from "@/lib/ad-plan";
import { readCaptions } from "@/lib/captions";
import { mediaUrl, outputUrls } from "@/lib/media-url";
import { useAdProgress, type AdProgress, type LiveVariant } from "@/lib/use-ad-progress";
import { celebrateFirstAd } from "@/lib/first-ad";
import { cn } from "@/lib/utils";
import type { VariationHook } from "@/lib/variations";
import { orderVersions, versionLabel } from "@/lib/versions";

// Live status of an ad and its hook variations (/app/ads/<id>): the big player on top (pick a
// version and a format, download it), then one card per version. Each card shows its steps:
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
        onClick={() =>
          startTransition(async () => {
            const next = await retryAd(variantId);
            setResult(next);
            if ("ok" in next) toast.success("Making the failed part again. The rest was kept.");
          })
        }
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
  label,
  stages,
  now,
  playing,
  onPlay,
  translate,
}: {
  variant: LiveVariant;
  /** "Main ad (hook 1)", "Hook variation 2", "Hook 1 · Hindi" (src/lib/versions.ts). */
  label: string;
  stages: TimelineStage[];
  now: number;
  /** Shown in the player right now. */
  playing: boolean;
  onPlay: () => void;
  /** The Translate button (finished original-language versions), or null. */
  translate: React.ReactNode;
}) {
  const failed = variant.status === "failed";
  const ready = variant.status === "ready";
  const translation = variant.kind === "translation";
  const left =
    !ready && !failed && now > 0 ? secondsLeft(stages, variant.tier, now, translation) : null;
  const captions = ready ? readCaptions(variant.captions) : null;

  return (
    <li
      className={cn(
        "space-y-3 rounded-2xl border bg-surface p-4",
        playing ? "border-brand-violet" : "border-border",
      )}
    >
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
        <span className="font-medium">{label}</span>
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
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={playing ? "secondary" : "outline"}
          aria-pressed={playing}
          onClick={onPlay}
        >
          <PlayIcon aria-hidden />
          {playing ? "In the player" : "Play"}
        </Button>
        {translate}
      </div>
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

/**
 * Says it when a version finishes or fails while the page is open, and celebrates the
 * workspace's very first finished ad with confetti (once, also when it finished while away).
 */
function useFinishedToasts(
  versions: { id: string; label: string; status: string }[],
  firstAdOf: string | null,
) {
  const seen = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const before = seen.current;
    seen.current = new Map(versions.map((version) => [version.id, version.status]));
    const ready = versions.some((version) => version.status === "ready");
    const celebrated = firstAdOf !== null && ready && celebrateFirstAd(firstAdOf);
    for (const { id, label, status } of versions) {
      const was = before?.get(id);
      if (!was || was === status) continue;
      if (status === "ready" && !celebrated) toast.success(`${label} is ready to watch.`);
      if (status === "failed") {
        toast.error(`Part of ${label} didn't work. You can retry it below.`);
      }
    }
  }, [versions, firstAdOf]);
}

export function AdStatus({
  projectId,
  firstAdOf,
  initial,
  brollClips,
  variations,
  translations,
  mediaBase,
}: {
  projectId: string;
  /** The workspace's id when this is its first ad (no other ad has finished yet), else null. */
  firstAdOf: string | null;
  initial: AdProgress;
  /** The public address of stored files (R2_PUBLIC_URL), or null when R2 isn't set up. */
  mediaBase: string | null;
  /** B-roll clips per ad (0 = B-roll off). */
  brollClips: number;
  /** "Make more variations" (null: the ad has no script to add hooks to). */
  variations: VariationOptions | null;
  /** "Translate" on finished versions (null: translations are off or the ad has no script). */
  translations: TranslationOptions | null;
}) {
  const { variants, jobs, renders, live } = useAdProgress(projectId, initial);
  const now = useNow();
  const ready = variants.filter((variant) => variant.status === "ready").length;
  const needsRetry = variants.filter((variant) => variant.status === "failed").length;
  const working = variants.some((variant) =>
    ["queued", "generating", "rendering"].includes(variant.status),
  );
  const main = variants.find((variant) => variant.kind === "original");
  const [selected, setSelected] = useState(() => main?.id ?? variants[0]?.id ?? "");
  // main ad, its translations, hook 2, its translations… (numbers as in the A/B pack)
  const versions = orderVersions(variants);
  const hooks = variants.filter((variant) => variant.kind !== "translation");
  const translationCount = variants.length - hooks.length;
  const items = versions.map(({ variant, ...version }): PlayerItem => ({
    id: variant.id,
    label: versionLabel({ variant, ...version }),
    hook: variant.hook_text,
    poster: mediaBase && variant.thumbnail_key ? mediaUrl(mediaBase, variant.thumbnail_key) : null,
    sources: mediaBase ? outputUrls(mediaBase, variant.outputs) : {},
    formats: variant.formats,
    waiting:
      variant.status === "failed"
        ? "This version needs a retry (see its card below)."
        : "This version is still being made. It plays here when it's ready.",
  }));
  useFinishedToasts(
    useMemo(
      () =>
        orderVersions(variants).map((version) => ({
          id: version.variant.id,
          label: versionLabel(version),
          status: version.variant.status,
        })),
      [variants],
    ),
    firstAdOf,
  );
  const play = (id: string) => {
    setSelected(id);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("ad-player")
      ?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };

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
      <div id="ad-player" className="scroll-mt-20">
        <AdPlayer
          items={items}
          selectedId={selected}
          onSelect={setSelected}
          downloadHref={(item, format) => videoDownloadHref(projectId, item.id, format)}
        />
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
            usedTexts={hooks.map((variant) => variant.hook_text)}
            adCount={hooks.length}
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
            onClick={() => toast.info("Packing your videos. The ZIP download starts by itself.")}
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
        {versions.map((version) => {
          const { variant } = version;
          const label = versionLabel(version);
          const canTranslate =
            translations && variant.kind !== "translation" && variant.status === "ready";
          return (
            <VariantCard
              key={variant.id}
              variant={variant}
              label={label}
              now={now}
              playing={variant.id === selected}
              onPlay={() => play(variant.id)}
              translate={
                canTranslate ? (
                  <TranslateAd
                    projectId={projectId}
                    variantId={variant.id}
                    label={label}
                    language={variant.language}
                    taken={variants
                      .filter((item) => item.parent_variant_id === variant.id)
                      .map((item) => item.language)}
                    options={{ ...translations, left: translations.left - translationCount }}
                  />
                ) : null
              }
              stages={variantTimeline({
                variantId: variant.id,
                jobs,
                renders: renders.filter((task) => task.ad_variant_id === variant.id),
                brollClips,
                translation: variant.kind === "translation",
              })}
            />
          );
        })}
      </ul>
    </div>
  );
}
