import { Skeleton } from "@/components/ui/skeleton";

// Placeholder shown for a moment while the sign-in form reads the page address.
export function AuthFormSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="mx-auto h-3 w-10" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}
