import Link from "next/link";
import { authContent } from "@config/onboarding";
import { siteConfig } from "@config/site";
import { Logo } from "@/components/marketing/logo";
import { VideoWall } from "@/components/marketing/video-wall";
import { AnimatedGradient } from "@/components/motion/animated-gradient";

// Split layout for /login, /signup and /onboarding: the form on the left, looping sample
// ads on the right (large screens only — on phones the form gets the whole screen).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { links } = siteConfig;
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative isolate flex flex-col px-5 py-6 sm:px-10">
        <AnimatedGradient className="lg:hidden" />
        <header>
          <Logo />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground touch:gap-y-0">
          {[links.terms, links.privacy, links.acceptableUse, links.aiContentPolicy].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center underline-offset-4 hover:text-foreground hover:underline touch:min-h-11"
            >
              {link.label}
            </Link>
          ))}
        </footer>
      </div>

      <aside className="relative isolate hidden overflow-hidden border-l border-border bg-surface lg:flex lg:flex-col lg:justify-center lg:px-10 lg:py-8">
        <AnimatedGradient />
        <VideoWall className="mx-auto w-full max-w-xl" />
        <div className="mx-auto mt-6 max-w-md text-center">
          <p className="font-heading text-2xl font-bold tracking-tight text-balance">
            {authContent.panelTitle}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{authContent.panelNote}</p>
        </div>
      </aside>
    </div>
  );
}
