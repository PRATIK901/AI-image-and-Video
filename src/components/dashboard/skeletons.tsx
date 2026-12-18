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

/** Brand kit page: kit tabs, form sections and the two-phone preview. */
export function BrandKitSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        <div className="grid grid-cols-2 gap-3 lg:order-last">
          <Skeleton className="aspect-[9/16] rounded-[1.6rem]" />
          <Skeleton className="aspect-[9/16] rounded-[1.6rem]" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

/** Products page: cards with a photo and two lines of text. */
export function ProductListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-[6.5rem] rounded-2xl" />
      ))}
    </div>
  );
}

/** One product: title, photo grid and form sections. */
export function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <Skeleton className="h-9 w-2/3 max-w-md rounded-lg" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="aspect-square rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-2xl" />
      <Skeleton className="h-44 rounded-2xl" />
    </div>
  );
}
