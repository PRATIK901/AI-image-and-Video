import type { Metadata } from "next";
import { Suspense } from "react";
import { siteConfig } from "@config/site";
import { AppHome } from "@/components/dashboard/app-home";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: siteConfig.auth.app.label,
  robots: { index: false, follow: false },
};

function AppHomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-2 h-10 w-64" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
    </div>
  );
}

// /app — dashboard home.
export default function AppHomePage({ searchParams }: PageProps<"/app">) {
  return (
    <Suspense fallback={<AppHomeSkeleton />}>
      <AppHome searchParams={searchParams} />
    </Suspense>
  );
}
