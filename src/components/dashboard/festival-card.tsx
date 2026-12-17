import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { appHref } from "@config/app";
import type { FestivalTemplate } from "@config/templates";
import { Badge } from "@/components/ui/badge";

/** A festival / sale-season template; opens Create ad with it selected. */
export function FestivalCard({
  template,
  upcoming = false,
}: {
  template: FestivalTemplate;
  upcoming?: boolean;
}) {
  return (
    <Link
      href={`${appHref("create")}?template=${template.id}`}
      className="group relative isolate flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 outline-none hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      <div
        aria-hidden
        className="absolute -top-10 -right-10 -z-10 size-32 rounded-full bg-brand-gradient opacity-20 blur-2xl transition-opacity group-hover:opacity-35"
      />
      <div className="flex items-start justify-between gap-2">
        <span aria-hidden className="text-3xl">
          {template.emoji}
        </span>
        {upcoming && <Badge variant="fast">Coming up</Badge>}
      </div>
      <h3 className="mt-3 font-medium">{template.name}</h3>
      <p className="text-xs text-muted-foreground">{template.when}</p>
      <p className="mt-2 flex-1 text-sm text-muted-foreground">{template.description}</p>
      <p className="mt-3 text-xs text-foreground/80 italic">“{template.hook}”</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-cyan">
        Use template
        <ArrowRightIcon
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </span>
    </Link>
  );
}
