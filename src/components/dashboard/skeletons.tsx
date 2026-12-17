import { Skeleton } from "@/components/ui/skeleton";

// Loading placeholders shaped like the real content, so nothing jumps when it arrives.

export function CardGridSkeleton({ count = 6, tall = false }: { count?: number; tall?: boolean }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={tall ? "aspect-[9/16] rounded-2xl" : "h-40 rounded-2xl"} />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-2">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-14 rounded-xl" />
      ))}
    </div>
  );
}

export function PanelSkeleton({ className = "h-48" }: { className?: string }) {
  return <Skeleton aria-busy="true" aria-label="Loading" className={`rounded-2xl ${className}`} />;
}
