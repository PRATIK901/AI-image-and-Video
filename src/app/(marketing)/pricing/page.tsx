import { Suspense } from "react";
import { pricingContent, pricingFaq } from "@config/landing";
import { CreditsTable } from "@/components/marketing/credits-table";
import { FreeTrialCallout } from "@/components/marketing/free-trial-callout";
import { PricingCalculator } from "@/components/marketing/pricing-calculator";
import { FaqAccordion, faqAsText } from "@/components/marketing/faq-accordion";
import { PlanCards, PlanControls } from "@/components/marketing/pricing-plans";
import { PricingSkeleton } from "@/components/marketing/pricing-skeleton";
import { SectionHeading } from "@/components/marketing/section-heading";
import { VisitorCurrency } from "@/components/marketing/visitor-currency";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { JsonLd } from "@/components/seo/json-ld";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

const { eyebrow, title, description } = pricingContent;

export const metadata = pageMetadata({
  title: "Pricing",
  description,
  path: "/pricing",
});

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
              <h2 className="sr-only">{pricingContent.plansTitle}</h2>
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
          <FaqAccordion id="pricing-faq-title" title={pricingContent.faqTitle} items={pricingFaq} />
          <JsonLd data={faqJsonLd(faqAsText(pricingFaq))} />
        </div>
      </div>
    </div>
  );
}
