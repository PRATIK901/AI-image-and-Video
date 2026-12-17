import { ComparisonTable } from "@/components/marketing/comparison-table";
import { FeaturesBento } from "@/components/marketing/features-bento";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { LanguageSwitcher } from "@/components/marketing/language-switcher";
import { UseCasesTabs } from "@/components/marketing/use-cases-tabs";

// Landing page, top to bottom. Words live in config/landing.ts.
export default function Home() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <FeaturesBento />
      <UseCasesTabs />
      <LanguageSwitcher />
      <ComparisonTable />
      <FinalCta />
    </>
  );
}
