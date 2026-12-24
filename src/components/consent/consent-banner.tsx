"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { consentContent, type ConsentChoice } from "@config/analytics";
import { siteConfig } from "@config/site";
import { saveConsentChoice } from "@/app/consent-actions";
import { Button } from "@/components/ui/button";
import { startAnalytics, stopAnalytics } from "@/lib/analytics-client";
import {
  onConsentBannerOpen,
  onConsentChange,
  openConsentBanner,
  readConsent,
  writeConsent,
} from "@/lib/consent";
import { publicEnv } from "@/lib/public-env";
import { cn } from "@/lib/utils";

// The cookie banner: bottom of every page until the visitor answers (and again from "Cookie
// settings" in the footer). "Accept analytics" and "Only necessary" are the same size: saying
// no is as easy as saying yes. Not a dialog: the page stays usable while it shows. Only shown
// when there is analytics to ask about (NEXT_PUBLIC_POSTHOG_KEY set).

const subscribe = (onChange: () => void) => onConsentChange(onChange);
// on the server (and while hydrating) nothing shows: the answer lives in the browser's cookie
const serverAnswer = () => "unknown" as const;

export function ConsentBanner() {
  const answer = useSyncExternalStore(subscribe, readConsent, serverAnswer);
  const [reopened, setReopened] = useState(false);
  const [saving, startSaving] = useTransition();
  const pathname = usePathname();

  useEffect(() => onConsentBannerOpen(() => setReopened(true)), []);

  if (!publicEnv.NEXT_PUBLIC_POSTHOG_KEY || (answer !== null && !reopened)) return null;
  // in the app on phones: above the tab bar
  const inApp = pathname.startsWith(siteConfig.auth.app.href);

  function choose(choice: ConsentChoice) {
    writeConsent(choice);
    setReopened(false);
    if (choice === "granted") startAnalytics();
    else stopAnalytics();
    startSaving(async () => {
      const result = await saveConsentChoice(choice);
      if ("error" in result) toast.error(result.error);
      else toast.success(consentContent.saved[choice]);
    });
  }

  return (
    <section
      aria-labelledby="consent-title"
      className={cn(
        "fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl animate-rise rounded-2xl border border-border-strong bg-surface-elevated p-4 shadow-2xl shadow-black/60 motion-reduce:animate-none sm:inset-x-4 sm:bottom-4 sm:p-5",
        inApp && "max-lg:bottom-[calc(4.75rem+env(safe-area-inset-bottom))]",
      )}
    >
      <h2 id="consent-title" className="font-heading text-sm font-semibold">
        {consentContent.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {consentContent.text}{" "}
        <Link
          href={`${siteConfig.links.privacy.href}#cookies`}
          className="text-foreground underline underline-offset-4 hover:text-brand-cyan"
        >
          {consentContent.policyLink}
        </Link>
      </p>
      <div className="mt-3 grid gap-2 sm:flex sm:justify-end">
        <Button variant="outline" disabled={saving} onClick={() => choose("denied")}>
          {consentContent.reject}
        </Button>
        <Button disabled={saving} onClick={() => choose("granted")}>
          {consentContent.accept}
        </Button>
      </div>
    </section>
  );
}

/** "Cookie settings" (footer): shows the banner again to change the answer. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentBanner} className={className}>
      {consentContent.settingsLink}
    </button>
  );
}
