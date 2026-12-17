import { ComparisonTable } from "@/components/marketing/comparison-table";
import { FeaturesBento } from "@/components/marketing/features-bento";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { LanguageSwitcher } from "@/components/marketing/language-switcher";
import { PricingSection } from "@/components/marketing/pricing-section";
import { ShowcaseSection } from "@/components/marketing/showcase-section";
import { UseCasesTabs } from "@/components/marketing/use-cases-tabs";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationJsonLd, pageMetadata, softwareApplicationJsonLd } from "@/lib/seo";
import { siteConfig } from "@config/site";

export const metadata = pageMetadata({
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  absoluteTitle: true,
  description: siteConfig.description,
  path: "/",
});

// Landing page, top to bottom. Words live in config/landing.ts.
export default function Home() {
  return (
    <>
      {/* Tells search engines who we are and what we sell (prices from config/pricing.ts). */}
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareApplicationJsonLd()} />
      <Hero />
      <HowItWorks />
      <ShowcaseSection />
      <FeaturesBento />
      <UseCasesTabs />
      <LanguageSwitcher />
      <ComparisonTable />
      <PricingSection />
      <FinalCta />
    </>
  );
}
