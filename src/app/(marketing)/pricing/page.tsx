import type { Metadata } from "next";
import { Suspense } from "react";
import { pricingContent } from "@config/landing";
import { CreditsTable } from "@/components/marketing/credits-table";
import { FreeTrialCallout } from "@/components/marketing/free-trial-callout";
import { PricingCalculator } from "@/components/marketing/pricing-calculator";
import { PricingFaq } from "@/components/marketing/pricing-faq";
import { PlanCards, PlanControls } from "@/components/marketing/pricing-plans";
import { PricingSkeleton } from "@/components/marketing/pricing-skeleton";
import { SectionHeading } from "@/components/marketing/section-heading";
import { VisitorCurrency } from "@/components/marketing/visitor-currency";
import { AnimatedGradient } from "@/components/motion/animated-gradient";

const { eyebrow, title, description } = pricingContent;

export const metadata: Metadata = {
  title: "Pricing",
  description,
};

// /pricing — plans, free trial, what credits buy, plan calculator and FAQ.
// Plan data: config/pricing.ts. Words: config/landing.ts (pricingContent, pricingFaq).
export default function PricingPage() {
  return (
    <div className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <AnimatedGradient />
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          as="h1"
          id="pricing-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        {/* Only this part waits for the visitor's country (INR or USD); the rest is prerendered. */}
        <Suspense fallback={<PricingSkeleton />}>
          <VisitorCurrency>
            <div className="mt-10 space-y-8">
              <PlanControls />
              <PlanCards />
            </div>
            <div className="mt-12">
              <FreeTrialCallout />
            </div>
            <div className="mt-12 grid gap-8 lg:grid-cols-2">
              <CreditsTable />
              <PricingCalculator />
            </div>
          </VisitorCurrency>
        </Suspense>

        <div className="mt-20 sm:mt-28">
          <PricingFaq />
        </div>
      </div>
    </div>
  );
}
