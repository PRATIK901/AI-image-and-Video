import { cn } from "@/lib/utils";

/** Look of a round filter button or link ("All", "Images", "Festivals"…), the same everywhere. */
export const filterChipClass = (active: boolean, className?: string) =>
  cn(
    "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-50 touch:h-11",
    active
      ? "border-brand-violet bg-brand-violet/15 text-foreground"
      : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
    className,
  );
