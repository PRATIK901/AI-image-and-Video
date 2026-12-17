import type { Metadata } from "next";
import { showcaseContent, showcaseItems } from "@config/showcase";
import { SectionHeading } from "@/components/marketing/section-heading";
import { ShowcaseGallery } from "@/components/marketing/showcase-gallery";
import { AnimatedGradient } from "@/components/motion/animated-gradient";

const { eyebrow, title, description } = showcaseContent.page;

export const metadata: Metadata = {
  title: "Showcase",
  description,
};

// /showcase — every sample ad, with filters. Items live in config/showcase.ts.
export default function ShowcasePage() {
  return (
    <section
      aria-labelledby="showcase-title"
      className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28"
    >
      <AnimatedGradient />
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          as="h1"
          id="showcase-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
        <ShowcaseGallery items={showcaseItems} filterable className="mt-12" />
      </div>
    </section>
  );
}
