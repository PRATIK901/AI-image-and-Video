"use client";

import { ArrowRightIcon, FlameIcon, InfoIcon } from "lucide-react";
import Link from "next/link";
import { captionStyles, musicMoods } from "@config/ad-style";
import { createAdHref } from "@config/app";
import { tones } from "@config/brand-kit";
import { hookStyleById } from "@config/hooks";
import type { AdTemplate } from "@config/templates";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { Badge } from "@/components/ui/badge";
import type { SeasonInfo } from "@/lib/templates";

// One ad template: muted preview video (plays only on screen), "Trending now", its copy, what
// it fills in, and "Use template" → the create-ad wizard, prefilled.

const labelOf = <T extends { id: string }>(items: readonly T[], id: string, key: keyof T) =>
  String(items.find((item) => item.id === id)?.[key] ?? id);

export function TemplateCard({
  template,
  season,
  playing,
}: {
  template: AdTemplate;
  season: SeasonInfo | null;
  /** false = previews paused (button, or reduced motion). */
  playing: boolean;
}) {
  const recipe = [
    template.hookStyles.map((style) => hookStyleById(style).name).join(", "),
    `${labelOf(tones, template.tone, "name")} tone`,
    `${labelOf(musicMoods, template.music, "label")} music`,
    `${labelOf(captionStyles, template.captionStyle, "label")} captions`,
  ];

  return (
    <article className="group relative isolate flex h-full card-hover flex-col overflow-hidden rounded-2xl border border-border bg-surface has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/60">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <LazyVideo
          src={template.preview.video}
          poster={template.preview.poster}
          playing={playing}
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
          className="card-zoom"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-background/70 to-transparent p-3">
          <span aria-hidden className="text-2xl">
            {template.emoji}
          </span>
          {season?.trending && (
            <Badge variant="fast" className="gap-1">
              <FlameIcon aria-hidden className="size-3" />
              Trending · {season.label}
            </Badge>
          )}
        </div>
        <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-3 pt-8 text-sm text-foreground italic">
          “{template.hook}”
        </p>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-medium">{template.name}</h3>
        {template.when && <p className="text-xs text-muted-foreground">{template.when}</p>}
        <p className="mt-2 text-sm text-muted-foreground">{template.description}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="What it fills in">
          {recipe.map((item) => (
            <li
              key={item}
              className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
            >
              {item}
            </li>
          ))}
          <li className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
            End card: “{template.endCardText}”
          </li>
        </ul>
        {template.note && (
          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
            <InfoIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {template.note}
          </p>
        )}
        <div className="mt-auto pt-4">
          <Link
            href={createAdHref({ template: template.id })}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-cyan outline-none after:absolute after:inset-0"
          >
            Use template
            <span className="sr-only">: {template.name}</span>
            <ArrowRightIcon
              aria-hidden
              className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
