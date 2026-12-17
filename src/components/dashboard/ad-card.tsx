import { ClapperboardIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AdCard as AdCardData } from "@/server/dashboard";

const statusLabels: Record<string, string> = {
  draft: "Draft",
  queued: "Queued",
  generating: "Generating",
  rendering: "Rendering",
  ready: "Ready",
  failed: "Failed",
};

/** One ad in a grid: 9:16 preview (placeholder until files are stored), status, title, hook. */
export function AdCard({ ad }: { ad: AdCardData }) {
  const working = ["queued", "generating", "rendering"].includes(ad.status);
  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-[9/16] overflow-hidden bg-surface-elevated">
        <div aria-hidden className="absolute inset-0 bg-brand-gradient opacity-25" />
        <ClapperboardIcon
          aria-hidden
          className={cn(
            "absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-white/70",
            working && "animate-pulse motion-reduce:animate-none",
          )}
        />
        <div className="absolute inset-x-2 top-2 flex justify-between gap-1">
          <Badge
            variant={
              ad.status === "ready" ? "new" : ad.status === "failed" ? "destructive" : "secondary"
            }
          >
            {statusLabels[ad.status] ?? ad.status}
          </Badge>
          <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white/80 uppercase">
            AI
          </span>
        </div>
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-medium">{ad.title}</h3>
        {ad.hook && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{ad.hook}</p>}
        <p className="mt-2 text-[11px] text-muted-foreground capitalize">
          {ad.language} · {ad.tier}
        </p>
      </div>
    </article>
  );
}
