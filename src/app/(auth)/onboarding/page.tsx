import type { Metadata } from "next";
import { Suspense } from "react";
import { onboardingContent } from "@config/onboarding";
import { OnboardingContent } from "@/components/auth/onboarding-content";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: onboardingContent.title,
  robots: { index: false, follow: false },
};

function OnboardingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

// /onboarding — 3 quick steps after the first sign-in (see OnboardingWizard).
export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <OnboardingContent searchParams={searchParams} />
    </Suspense>
  );
}
