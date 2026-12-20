"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { siteConfig } from "@config/site";
import { Logo } from "@/components/marketing/logo";
import { MobileMenu } from "@/components/marketing/mobile-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Sticky glass navbar. Mostly see-through at the top of the page,
// more solid (with a border and shadow) once the visitor scrolls.
export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 anchored-[site-header] motion-reduce:transition-none",
        scrolled
          ? "border-border bg-background/80 shadow-lg shadow-black/30 backdrop-blur-xl"
          : "border-transparent bg-background/20 backdrop-blur-md",
      )}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6"
      >
        <Logo />

        <ul className="hidden items-center gap-1 md:flex">
          {siteConfig.nav.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-[current=page]:text-foreground touch:min-h-11"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href={siteConfig.auth.login.href} />}
          >
            {siteConfig.auth.login.label}
          </Button>
          <Button nativeButton={false} render={<Link href={siteConfig.auth.signup.href} />}>
            {siteConfig.auth.signup.label}
          </Button>
        </div>

        <MobileMenu />
      </nav>
    </header>
  );
}
