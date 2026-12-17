import { Skeleton } from "@/components/ui/skeleton";

// Placeholder shown for a split second while a blog post streams in after a client-side
// navigation. Same layout as the real header + first paragraphs, so nothing jumps.
export function BlogPostSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mt-8">
      <div className="flex gap-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="mt-5 h-10 w-full sm:h-12" />
      <Skeleton className="mt-3 h-10 w-2/3 sm:h-12" />
      <Skeleton className="mt-5 h-4 w-64" />
      <div className="mt-10 space-y-3">
        {["w-full", "w-full", "w-11/12", "w-full", "w-4/5"].map((width, i) => (
          <Skeleton key={i} className={`h-5 ${width}`} />
        ))}
      </div>
    </div>
  );
}
