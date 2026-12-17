import Link from "next/link";
import { BadgeCheckIcon, IndianRupeeIcon, MapPinIcon, ShieldCheckIcon } from "lucide-react";
import { aboutContent } from "@config/company";
import { siteConfig } from "@config/site";
import { SectionHeading } from "@/components/marketing/section-heading";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { FadeIn } from "@/components/motion/fade-in";
import { StaggerChildren, StaggerItem } from "@/components/motion/stagger-children";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

const { eyebrow, title, intro, story, values, responsible } = aboutContent;

export const metadata = pageMetadata({
  title: "About",
  description: intro,
  path: "/about",
});

// One icon per value card, in the same order as aboutContent.values.
const valueIcons = [MapPinIcon, ShieldCheckIcon, IndianRupeeIcon];

// /about — who we are and how we use AI responsibly. Words: config/company.ts (aboutContent).
export default function AboutPage() {
  return (
    <div className="relative isolate overflow-hidden px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <AnimatedGradient />
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          as="h1"
          id="about-title"
          eyebrow={eyebrow}
          title={title}
          description={intro}
        />

        <FadeIn className="mx-auto mt-16 max-w-[68ch]">
          <h2 className="text-2xl font-semibold sm:text-3xl">{story.title}</h2>
          <div className="mt-4 space-y-4 text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {story.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </FadeIn>

        <StaggerChildren as="ul" className="mt-16 grid gap-4 sm:grid-cols-3">
          {values.map((value, i) => {
            const Icon = valueIcons[i] ?? BadgeCheckIcon;
            return (
              <StaggerItem as="li" key={value.title} className="rounded-2xl glass p-6">
                <Icon aria-hidden="true" className="size-6 text-brand-cyan" />
                <h3 className="mt-4 text-lg font-semibold">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </StaggerItem>
            );
          })}
        </StaggerChildren>

        <FadeIn className="mx-auto mt-16 max-w-[68ch]">
          <h2 className="text-2xl font-semibold sm:text-3xl">{responsible.title}</h2>
          <ul className="mt-5 space-y-3">
            {responsible.points.map((point) => (
              <li key={point} className="flex gap-3 text-base leading-7 text-muted-foreground">
                <BadgeCheckIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-success" />
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted-foreground">
            Read our{" "}
            <Link
              href={siteConfig.links.aiContentPolicy.href}
              className="text-foreground underline underline-offset-4"
            >
              {siteConfig.links.aiContentPolicy.label}
            </Link>{" "}
            and{" "}
            <Link
              href={siteConfig.links.acceptableUse.href}
              className="text-foreground underline underline-offset-4"
            >
              {siteConfig.links.acceptableUse.label} Policy
            </Link>
            .
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href={siteConfig.auth.signup.href} />}
            >
              {siteConfig.auth.signup.label}
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href={siteConfig.links.contact.href} />}
            >
              Talk to us
            </Button>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
