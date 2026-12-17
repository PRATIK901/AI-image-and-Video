import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { finalCtaContent } from "@config/landing";
import { siteConfig } from "@config/site";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";

// Closing call-to-action band with the brand gradient.
export function FinalCta() {
  const { title, description, secondary } = finalCtaContent;

  return (
    <section aria-labelledby="final-cta-title" className="px-4 pt-8 pb-20 sm:px-6 sm:pb-28">
      <FadeIn className="mx-auto max-w-6xl">
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand-gradient px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
          {/* Soft light spots that drift slowly (still for reduced motion) */}
          <div
            aria-hidden
            className="absolute -top-24 -left-16 -z-10 size-72 animate-aurora rounded-full bg-white/25 blur-3xl motion-reduce:animate-none"
          />
          <div
            aria-hidden
            className="absolute -right-16 -bottom-28 -z-10 size-80 animate-aurora rounded-full bg-black/20 blur-3xl [animation-delay:-9s] motion-reduce:animate-none"
          />

          <h2
            id="final-cta-title"
            className="mx-auto max-w-3xl text-3xl font-bold text-balance sm:text-5xl"
          >
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-pretty opacity-80 sm:text-lg">
            {description}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              variant="secondary"
              nativeButton={false}
              render={<Link href={siteConfig.auth.signup.href} />}
              className="bg-background text-foreground hover:bg-background/90"
            >
              {siteConfig.auth.signup.label}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href={siteConfig.links.pricing.href} />}
              className="border-black/25 bg-transparent text-primary-foreground hover:bg-black/10 dark:border-black/25 dark:bg-transparent dark:hover:bg-black/10"
            >
              {secondary}
            </Button>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
