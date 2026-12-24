import { InfinityIcon, SparklesIcon } from "lucide-react";
import { Fragment } from "react";
import { heroContent } from "@config/landing";
import { HeroForm } from "@/components/marketing/hero-form";
import { socialNetworks } from "@/components/marketing/social-icons";
import { VideoWall } from "@/components/marketing/video-wall";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { GlowCursor } from "@/components/motion/glow-cursor";
import { Badge } from "@/components/ui/badge";

const platformIcons = {
  Meta: InfinityIcon,
  Instagram: socialNetworks.instagram.Icon,
  YouTube: socialNetworks.youtube.Icon,
};

// Landing-page hero: headline + product-link form on the left,
// scrolling wall of sample ads on the right (below on phones).
// Words live in config/landing.ts; sample videos in config/samples.ts.
export function Hero() {
  const { badge, headline, subheadline, trust, stats } = heroContent;

  return (
    <section className="relative isolate overflow-hidden">
      <AnimatedGradient />
      <GlowCursor />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:pt-12 lg:pb-20">
        <div className="text-center lg:text-left">
          <div className="animate-rise motion-reduce:animate-none">
            <Badge variant="new">
              <SparklesIcon data-icon="inline-start" />
              {badge}
            </Badge>
          </div>

          {/* The headline and subheadline show at once (no fade): they are the first thing
              people read, and what Lighthouse times as the "largest contentful paint". */}
          <h1 className="mt-5 text-[2.6rem] leading-[1.05] font-bold text-balance sm:text-6xl lg:text-[4.1rem]">
            {headline.start}{" "}
            <span className="text-brand-gradient">
              {/* Each word stays on one line, so "scroll-stopping" never breaks at the hyphen. */}
              {headline.highlight.split(" ").map((word, index) => (
                <Fragment key={word}>
                  {index > 0 && " "}
                  <span className="whitespace-nowrap">{word}</span>
                </Fragment>
              ))}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg lg:mx-0">
            {subheadline}
          </p>

          <div className="mx-auto mt-8 max-w-xl animate-rise [animation-delay:100ms] motion-reduce:animate-none lg:mx-0">
            <HeroForm />
          </div>

          <div className="animate-rise [animation-delay:180ms] motion-reduce:animate-none">
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-muted-foreground lg:justify-start">
              <span>{trust.label}</span>
              <ul className="flex flex-wrap justify-center gap-2">
                {trust.platforms.map((platform) => {
                  const Icon = platformIcons[platform];
                  return (
                    <li
                      key={platform}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/[0.03] px-3 py-1 text-foreground/90"
                    >
                      <Icon aria-hidden className="size-4" />
                      {platform}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="animate-rise [animation-delay:260ms] motion-reduce:animate-none">
            <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3 lg:mx-0">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col-reverse rounded-xl glass px-3 py-3 text-center lg:text-left"
                >
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className="text-brand-gradient font-heading text-2xl font-bold">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="animate-rise [animation-delay:150ms] motion-reduce:animate-none">
          <VideoWall />
        </div>
      </div>
    </section>
  );
}
