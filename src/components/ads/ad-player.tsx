"use client";

import { ClapperboardIcon, DownloadIcon } from "lucide-react";
import { useState } from "react";
import { adFormats } from "@config/ad-style";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The big player of an ad (/app/ads/<id> and the public /v/<id> page): one version (main ad or
// a hook variation) in one format, with a 9:16 / 4:5 / 1:1 switcher, the versions as chips
// and, in the app, a download per format. Never autoplays: the viewer presses play.

export type PlayerItem = {
  id: string;
  label: string;
  hook: string | null;
  poster: string | null;
  /** Finished files: format → address. */
  sources: Record<string, string>;
  /** Every format this version is made in (some may still be rendering). */
  formats: string[];
  /** Shown instead of the video while there is no file yet. */
  waiting?: string;
};

/** As big as fits: the full width, but never taller than 70% of the screen. */
function frameSize(ratio: string) {
  const [width, height] = ratio.split("/").map(Number);
  return { aspectRatio: ratio, width: `min(100%, calc(70dvh * ${width} / ${height}))` };
}

export function AdPlayer({
  items,
  selectedId,
  onSelect,
  downloadHref,
  className,
}: {
  items: PlayerItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Where to download a version in a format (app only). */
  downloadHref?: (item: PlayerItem, format: string) => string;
  className?: string;
}) {
  const item = items.find((entry) => entry.id === selectedId) ?? items[0];
  const [wanted, setWanted] = useState<string>("9:16");
  if (!item) return null;

  // the format the viewer picked, else the first one this version has finished
  const ready = adFormats.filter((format) => item.sources[format.id]);
  const format =
    ready.find((entry) => entry.id === wanted) ??
    ready[0] ??
    adFormats.find((entry) => entry.id === item.formats[0]) ??
    adFormats[0];
  const src = item.sources[format.id];

  return (
    <section aria-label="Player" className={cn("space-y-3", className)}>
      {items.length > 1 && (
        <div role="group" aria-label="Version" className="flex flex-wrap gap-2">
          {items.map((entry) => (
            <Button
              key={entry.id}
              size="sm"
              variant={entry.id === item.id ? "default" : "outline"}
              aria-pressed={entry.id === item.id}
              onClick={() => onSelect(entry.id)}
            >
              {entry.label}
            </Button>
          ))}
        </div>
      )}

      <div className="grid place-items-center rounded-2xl border border-border bg-black/40 p-2 sm:p-4">
        <div
          className="relative w-full max-w-full overflow-hidden rounded-xl bg-surface-elevated"
          style={frameSize(format.ratio)}
        >
          {src ? (
            // captions are burned into the video itself
            <video
              key={src}
              src={src}
              poster={item.poster ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="size-full object-contain"
            />
          ) : (
            <div className="grid size-full place-items-center p-6 text-center">
              <div aria-hidden className="absolute inset-0 bg-brand-gradient opacity-20" />
              <p className="relative flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <ClapperboardIcon aria-hidden className="size-8 text-white/70" />
                {item.waiting ?? "This version is still being made."}
              </p>
            </div>
          )}
          <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
            AI-generated
          </span>
        </div>
      </div>

      {item.hook && <p className="text-sm text-muted-foreground">“{item.hook}”</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Format" className="flex gap-1 rounded-xl bg-surface p-1">
          {adFormats
            .filter((entry) => item.formats.includes(entry.id))
            .map((entry) => (
              <Button
                key={entry.id}
                size="sm"
                variant={entry.id === format.id ? "secondary" : "ghost"}
                aria-pressed={entry.id === format.id}
                disabled={!item.sources[entry.id]}
                title={item.sources[entry.id] ? entry.hint : "Still being made"}
                onClick={() => setWanted(entry.id)}
              >
                {entry.id}
              </Button>
            ))}
        </div>
        {downloadHref && ready.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ready.map((entry) => (
              <Button
                key={entry.id}
                size="sm"
                variant="outline"
                nativeButton={false}
                render={<a href={downloadHref(item, entry.id)} download />}
              >
                <DownloadIcon aria-hidden />
                {entry.id}
                <span className="sr-only"> video of {item.label}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
