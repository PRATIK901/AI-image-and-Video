"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { templateCategories, type AdTemplate, type TemplateCategory } from "@config/templates";
import { TemplateCard } from "@/components/templates/template-card";
import { Button } from "@/components/ui/button";
import type { SeasonInfo } from "@/lib/templates";
import { cn } from "@/lib/utils";

// A grid of template cards, with a Pause / Play button for the preview videos (still for
// reduced-motion users) and, on /app/templates, category filters.

export type TemplateItem = { template: AdTemplate; season: SeasonInfo | null };

export function TemplateGrid({
  items,
  filters = false,
  className,
}: {
  items: TemplateItem[];
  filters?: boolean;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [category, setCategory] = useState<TemplateCategory | "all">("all");
  const shown = items.filter((item) => category === "all" || item.template.category === category);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {filters ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
            {[{ id: "all" as const, label: "All" }, ...templateCategories].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  category === item.id
                    ? "border-primary bg-primary/10"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
          className="motion-reduce:hidden"
        >
          {paused ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
          {paused ? "Play previews" : "Pause previews"}
        </Button>
      </div>
      <ul
        className={cn(
          "grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
          className,
        )}
      >
        {shown.map((item) => (
          <li key={item.template.id}>
            <TemplateCard
              template={item.template}
              season={item.season}
              playing={!paused && !reduceMotion}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
