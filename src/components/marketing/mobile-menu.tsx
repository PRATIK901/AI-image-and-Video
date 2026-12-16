"use client";

import { MenuIcon } from "lucide-react";
import { motion, type Variants } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { siteConfig } from "@config/site";
import { Logo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

// Links slide in one after another each time the menu opens.
const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

// Full-screen menu for phones (hidden from md breakpoint up).
// Built on an accessible dialog: focus is trapped inside, Esc closes it, page scroll is locked.
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />}
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="top"
        className="h-dvh gap-0 border-none bg-background/95 backdrop-blur-xl data-[side=top]:h-dvh"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex h-16 items-center px-4">
          <Logo onClick={close} />
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 pt-6">
          <motion.ul variants={listVariants} initial="hidden" animate="show" className="space-y-1">
            {siteConfig.nav.map((link) => (
              <motion.li key={link.href} variants={itemVariants}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="block rounded-xl px-3 py-3 font-heading text-3xl font-bold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-[current=page]:text-brand-gradient"
                >
                  {link.label}
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        </nav>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="grid gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <Button
            size="lg"
            variant="secondary"
            nativeButton={false}
            render={<Link href={siteConfig.auth.login.href} onClick={close} />}
          >
            {siteConfig.auth.login.label}
          </Button>
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href={siteConfig.auth.signup.href} onClick={close} />}
          >
            {siteConfig.auth.signup.label}
          </Button>
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}
