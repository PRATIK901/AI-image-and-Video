"use client";

import { CheckIcon, CircleAlertIcon, ClapperboardIcon, LoaderCircleIcon } from "lucide-react";
import { useAdVariants, type LiveVariant } from "@/lib/use-ad-variants";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Live status of an ad and its hook variations (/app/ads/<id>): each one moves through
// queued → generating → rendering → ready (or failed, credits refunded automatically).

const stages = [
  { id: "queued", label: "Queued" },
  { id: "generating", label: "Making voice & video" },
  { id: "rendering", label: "Editing" },
  { id: "ready", label: "Ready" },
] as const;

const stageIndex = (status: LiveVariant["status"]) =>
  status === "draft" ? 0 : stages.findIndex((stage) => stage.id === status);

export function AdStatus({ projectId, initial }: { projectId: string; initial: LiveVariant[] }) {
  const { variants, live } = useAdVariants(projectId, initial);
  const ready = variants.filter((variant) => variant.status === "ready").length;
  const working = variants.some((variant) =>
    ["queued", "generating", "rendering"].includes(variant.status),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" aria-live="polite" className="font-medium">
          {ready} of {variants.length} ready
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
          This takes a few minutes. You can leave this page: your ads keep going and wait for you in
          My ads.
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {variants.map((variant, index) => {
          const at = stageIndex(variant.status);
          const failed = variant.status === "failed";
          return (
            <li
              key={variant.id}
              className="space-y-3 rounded-2xl border border-border bg-surface p-4"
            >
              <div className="relative grid aspect-[9/16] max-h-80 w-full place-items-center overflow-hidden rounded-xl bg-surface-elevated">
                <div aria-hidden className="absolute inset-0 bg-brand-gradient opacity-20" />
                <ClapperboardIcon
                  aria-hidden
                  className={cn(
                    "relative size-8 text-white/70",
                    !failed &&
                      variant.status !== "ready" &&
                      "animate-pulse motion-reduce:animate-none",
                  )}
                />
                <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
                  AI
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {variant.kind === "original" ? "Main ad" : `Hook variation ${index + 1}`}
                </span>
                {variant.watermarked && <Badge variant="secondary">Watermarked trial</Badge>}
              </div>
              {variant.hook_text && (
                <p className="line-clamp-2 text-sm text-muted-foreground">“{variant.hook_text}”</p>
              )}
              {failed ? (
                <p className="flex items-start gap-1.5 text-sm text-destructive">
                  <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {variant.error ?? "Something went wrong."} Your credits for it were refunded.
                </p>
              ) : (
                <ol className="space-y-1.5" aria-label="Progress">
                  {stages.map((stage, stageAt) => {
                    const done = stageAt < at || variant.status === "ready";
                    const current = stageAt === at && variant.status !== "ready";
                    return (
                      <li
                        key={stage.id}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "flex items-center gap-2 text-sm",
                          done || current ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-5 place-items-center rounded-full border",
                            done && "border-transparent bg-brand-violet text-white",
                            current && "border-brand-violet",
                          )}
                        >
                          {done && <CheckIcon className="size-3" />}
                          {current && (
                            <LoaderCircleIcon className="size-3 animate-spin text-brand-violet motion-reduce:animate-none" />
                          )}
                        </span>
                        {stage.label}
                        {done && <span className="sr-only"> (done)</span>}
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="text-xs text-muted-foreground capitalize">
                {variant.language} · {variant.tier} · {variant.formats.join(", ")}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
