import { cacheLife } from "next/cache";
import Link from "next/link";
import { siteConfig, type NavLink } from "@config/site";
import { CookieSettingsButton } from "@/components/consent/consent-banner";
import { Logo } from "@/components/marketing/logo";
import { socialNetworks } from "@/components/marketing/social-icons";
import { buttonVariants } from "@/components/ui/button";
import { publicEnv } from "@/lib/env";

// The year is cached for a day, so the page can stay pre-built (fast)
// and still shows the new year shortly after 1 January.
async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

// Small SVG flag: Windows has no flag emoji (it shows the letters "IN" instead).
// Fixed national colours, so raw hex values are fine here.
function IndiaFlag() {
  return (
    <svg
      viewBox="0 0 30 20"
      role="img"
      aria-label="India flag"
      className="mx-1 inline-block h-[0.9em] w-auto rounded-[2px] align-[-0.1em]"
    >
      <rect width="30" height="20" fill="#ffffff" />
      <rect width="30" height="6.67" fill="#ff9933" />
      <rect y="13.33" width="30" height="6.67" fill="#138808" />
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="15" cy="10" r="0.6" fill="#000080" />
    </svg>
  );
}

function FooterColumn({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <ul className="mt-4 space-y-3 touch:mt-2 touch:space-y-0">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="rounded text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 touch:flex touch:min-h-11 touch:items-center"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Footer() {
  const year = await getCurrentYear();
  // Swap the 🇮🇳 emoji in the config text for the SVG flag.
  const [madeInBefore = "", madeInAfter = ""] = siteConfig.madeIn.split("🇮🇳");
  const socials = Object.entries(siteConfig.social) as [keyof typeof socialNetworks, string][];

  return (
    <footer className="border-t border-border bg-surface/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4 lg:grid-cols-6">
          <div className="col-span-2 space-y-4 md:col-span-4 lg:col-span-2">
            <Logo />
            <p className="max-w-xs text-sm text-muted-foreground">{siteConfig.tagline}</p>
            <ul className="flex gap-1" aria-label="Social media">
              {socials.map(([network, url]) => {
                const { label, Icon } = socialNetworks[network];
                return (
                  <li key={network}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${siteConfig.name} on ${label}`}
                      className={buttonVariants({ variant: "ghost", size: "icon" })}
                    >
                      <Icon className="size-5" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
          <FooterColumn title="Product" links={siteConfig.footer.product} />
          <FooterColumn title="Use cases" links={siteConfig.footer.useCases} />
          <FooterColumn title="Company" links={siteConfig.footer.company} />
          <FooterColumn title="Legal" links={siteConfig.footer.legal} />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.name}. All rights reserved.
            {publicEnv.NEXT_PUBLIC_POSTHOG_KEY && (
              <>
                {" · "}
                <CookieSettingsButton className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:min-h-11" />
              </>
            )}
          </p>
          <p>
            {madeInBefore.trim()}
            <IndiaFlag />
            {madeInAfter.trim()}
          </p>
        </div>
      </div>
    </footer>
  );
}
