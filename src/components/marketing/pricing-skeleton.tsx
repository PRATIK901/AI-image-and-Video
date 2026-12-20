import { Skeleton } from "@/components/ui/skeleton";

// Shown for a split second while the visitor's currency is worked out (Suspense fallback).
// Same rough size as the real cards, so the page doesn't jump.
export function PricingSkeleton() {
  return (
    <div aria-hidden className="space-y-8">
      <Skeleton className="mx-auto h-10 w-64 rounded-full touch:h-[3.25rem]" />
      <div className="grid gap-6 pt-3 md:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-[34rem] rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
