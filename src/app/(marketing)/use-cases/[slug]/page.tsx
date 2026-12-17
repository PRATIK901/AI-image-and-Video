import { ArrowRightIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { freeTrialLine } from "@config/pricing";
import { siteConfig, pathForUseCase, useCaseSlugs } from "@config/site";
import { getUseCase, samplesFor, useCasesIndex } from "@config/use-cases";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { ShowcaseGallery } from "@/components/marketing/showcase-gallery";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { FadeIn } from "@/components/motion/fade-in";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { JsonLd } from "@/components/seo/json-ld";
import { Button } from "@/components/ui/button";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

// SEO landing pages /use-cases/<slug>. Content: config/use-cases.ts. All pages are built
// ahead of time; unknown slugs show the 404 page.
export function generateStaticParams() {
  return useCaseSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/use-cases/[slug]">) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) return {};
  return pageMetadata({
    title: useCase.seoTitle,
    description: useCase.seoDescription,
    path: `/use-cases/${slug}`,
    ownImage: true,
  });
}

export default async function UseCasePage({ params }: PageProps<"/use-cases/[slug]">) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) notFound();

  const copy = useCasesIndex;
  const others = useCaseSlugs.filter((other) => other !== slug);
  const samples = samplesFor(useCase);

  return (
    <div className="relative isolate overflow-hidden">
      <JsonLd data={faqJsonLd(useCase.faq)} />

      {/* Hero */}
      <section className="relative px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-20">
        <AnimatedGradient />
        <FadeIn className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold tracking-wide text-brand-violet uppercase">
            {useCase.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-bold text-balance sm:text-6xl">{useCase.headline}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-muted-foreground">
            {useCase.intro}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href={siteConfig.auth.signup.href} />}
            >
              {copy.cta}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href={siteConfig.links.pricing.href} />}
            >
              {copy.pricingLink}
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{freeTrialLine}</p>
        </FadeIn>
      </section>

      {/* Sample videos (from the showcase) */}
      <section aria-labelledby="samples-title" className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 id="samples-title" className="text-center text-3xl font-bold sm:text-4xl">
            {copy.samplesTitle}
          </h2>
          <p className="mt-3 text-center text-sm text-muted-foreground">{copy.samplesNote}</p>
          {/* 3 samples: 3 narrower columns, so there's no empty gap on the right */}
          <ShowcaseGallery
            items={samples}
            maxColumns={samples.length < 4 ? 3 : 4}
            className={cn("mt-10", samples.length < 4 && "mx-auto max-w-4xl")}
          />
        </div>
      </section>

      {/* Benefits */}
      <section aria-labelledby="benefits-title" className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 id="benefits-title" className="text-center text-3xl font-bold sm:text-4xl">
            {copy.benefitsTitle}
          </h2>
          <StaggerChildren as="ul" className="mt-10 grid gap-4 sm:grid-cols-2">
            {useCase.benefits.map((benefit) => (
              <StaggerItem as="li" key={benefit.title} className="rounded-2xl glass p-6">
                <CheckCircle2Icon aria-hidden="true" className="size-6 text-brand-cyan" />
                <h3 className="mt-4 text-lg font-semibold">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {benefit.description}
                </p>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* FAQ */}
      <div className="px-4 pb-20 sm:px-6">
        <FaqAccordion id="use-case-faq-title" title={copy.faqTitle} items={useCase.faq} />
      </div>

      {/* Closing call to action */}
      <section aria-labelledby="cta-title" className="px-4 pb-20 sm:px-6">
        <FadeIn className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl glass p-8 text-center glow-brand sm:p-12">
          <h2 id="cta-title" className="text-3xl font-bold text-balance sm:text-4xl">
            {useCase.ctaTitle}
          </h2>
          <p className="mt-3 text-muted-foreground">{freeTrialLine}</p>
          <Button
            size="lg"
            className="mt-6"
            nativeButton={false}
            render={<Link href={siteConfig.auth.signup.href} />}
          >
            {copy.cta}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </FadeIn>
      </section>

      {/* Links to the other use cases (helps visitors and search engines find them) */}
      <nav aria-labelledby="more-use-cases" className="border-t border-border px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 id="more-use-cases" className="text-sm font-semibold">
            More use cases
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {others.map((other) => (
              <li key={other}>
                <Link
                  href={pathForUseCase(other)}
                  className="inline-flex rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {siteConfig.useCasePages[other]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </div>
  );
}
