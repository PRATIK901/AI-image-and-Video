import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { showcaseContent, showcaseItems } from "@config/showcase";
import { siteConfig } from "@config/site";
import { SectionHeading } from "@/components/marketing/section-heading";
import { ShowcaseGallery } from "@/components/marketing/showcase-gallery";
import { Button } from "@/components/ui/button";

// How many ads the home page shows (the rest are on /showcase).
const HOME_ITEMS = 8;

// Home-page section: the first ads of the showcase gallery + a link to see them all.
export function ShowcaseSection() {
  const { eyebrow, title, description, cta } = showcaseContent.home;

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-section-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          id="showcase-section-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
        <ShowcaseGallery items={showcaseItems.slice(0, HOME_ITEMS)} className="mt-12" />
        <div className="mt-8 text-center">
          <Button
            variant="outline"
            size="lg"
            nativeButton={false}
            render={<Link href={siteConfig.links.showcase.href} />}
          >
            {cta}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </section>
  );
}
