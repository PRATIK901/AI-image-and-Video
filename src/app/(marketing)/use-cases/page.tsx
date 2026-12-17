import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { siteConfig, pathForUseCase, useCaseSlugs } from "@config/site";
import { useCases, useCasesIndex } from "@config/use-cases";
import { SectionHeading } from "@/components/marketing/section-heading";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { pageMetadata } from "@/lib/seo";

const { eyebrow, title, description } = useCasesIndex;

export const metadata = pageMetadata({ title, description, path: siteConfig.links.useCases.href });

// /use-cases — list of all use-case landing pages (config/use-cases.ts).
export default function UseCasesPage() {
  return (
    <div className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <AnimatedGradient />
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          as="h1"
          id="use-cases-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
        <StaggerChildren as="ul" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {useCaseSlugs.map((slug) => {
            const useCase = useCases[slug];
            return (
              <StaggerItem as="li" key={slug}>
                <Link
                  href={pathForUseCase(slug)}
                  className="group flex h-full flex-col rounded-2xl glass p-6 transition-colors hover:bg-white/5"
                >
                  <span className="text-xs font-semibold tracking-wide text-brand-violet uppercase">
                    {siteConfig.useCasePages[slug]}
                  </span>
                  <span className="mt-3 font-heading text-xl font-semibold">
                    {useCase.headline}
                  </span>
                  <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {useCase.intro}
                  </span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="mt-5 size-5 text-brand-cyan transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerChildren>
      </div>
    </div>
  );
}
