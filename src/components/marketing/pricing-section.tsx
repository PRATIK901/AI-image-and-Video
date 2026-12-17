import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { pricingContent } from "@config/landing";
import { siteConfig } from "@config/site";
import { PlanCards, PlanControls } from "@/components/marketing/pricing-plans";
import { PricingSkeleton } from "@/components/marketing/pricing-skeleton";
import { SectionHeading } from "@/components/marketing/section-heading";
import { VisitorCurrency } from "@/components/marketing/visitor-currency";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";

// Home-page pricing: currency switch + plan cards, and a link to the full /pricing page.
export function PricingSection() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-section-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          id="pricing-section-title"
          eyebrow={pricingContent.eyebrow}
          title={pricingContent.homeTitle}
          description={pricingContent.description}
        />
        <FadeIn className="mt-10">
          {/* Waits for the visitor's country (INR or USD); the rest of the page is prerendered. */}
          <Suspense fallback={<PricingSkeleton />}>
            <VisitorCurrency>
              <div className="space-y-8">
                <PlanControls />
                <PlanCards />
              </div>
            </VisitorCurrency>
          </Suspense>
        </FadeIn>
        <div className="mt-8 text-center">
          <Button
            variant="outline"
            size="lg"
            nativeButton={false}
            render={<Link href={siteConfig.links.pricing.href} />}
          >
            {pricingContent.homeLink}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </section>
  );
}
