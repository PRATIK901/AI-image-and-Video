import Link from "next/link";
import { siteConfig } from "@config/site";
import { AnimatedGradient } from "@/components/motion/animated-gradient";
import { GlowCursor } from "@/components/motion/glow-cursor";
import { Button } from "@/components/ui/button";

// Temporary home page: a simple hero so the navbar and footer can be reviewed.
// The real landing page comes in a later prompt.
export default function Home() {
  return (
    <section className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center overflow-hidden px-4 py-24">
      <AnimatedGradient />
      <GlowCursor />
      <div className="mx-auto max-w-3xl space-y-6 text-center">
        <h1 className="text-4xl font-bold sm:text-6xl">
          {siteConfig.name}
          <span className="block text-brand-gradient">{siteConfig.tagline}</span>
        </h1>
        <p className="mx-auto max-w-xl text-muted-foreground">{siteConfig.description}</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href={siteConfig.auth.signup.href} />}
          >
            {siteConfig.auth.signup.label}
          </Button>
          <Button
            size="lg"
            variant="glow"
            nativeButton={false}
            render={<Link href={siteConfig.links.showcase.href} />}
          >
            See examples
          </Button>
        </div>
      </div>
    </section>
  );
}
