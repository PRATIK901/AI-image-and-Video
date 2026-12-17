import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { Skeleton } from "@/components/ui/skeleton";

// Placeholder shown for a split second while a use-case page's content streams in after a
// client-side navigation. Same layout as the real hero + sample ads, so nothing jumps.
export function UseCaseSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <section className="relative px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-20">
        <AnimatedGradient />
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-5 h-10 w-full max-w-xl sm:h-14" />
          <Skeleton className="mt-3 h-10 w-4/5 max-w-lg sm:h-14" />
          <Skeleton className="mt-6 h-5 w-full max-w-2xl" />
          <Skeleton className="mt-2 h-5 w-3/4 max-w-xl" />
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:flex-row">
            <Skeleton className="h-11 w-full rounded-lg sm:w-36" />
            <Skeleton className="h-11 w-full rounded-lg sm:w-36" />
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 pb-20 sm:gap-4 sm:px-6 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-[9/16] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
