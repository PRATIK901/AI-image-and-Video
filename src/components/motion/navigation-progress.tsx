"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// A thin line at the top of the screen from the tap on a link until the new page is there, so a
// slow connection never looks like a tap that did nothing. Quick pages never show it (it starts
// after 150 ms). After a while it also says so in words. In the root layout, inside <Suspense>.

/** Say "still loading" after this long. */
const slowAfterMs = 6000;
/** Stop waiting (e.g. the link was a file, or it led back to the same page). */
const giveUpAfterMs = 30_000;

/** Where this click leads, if it opens another page of this site in this tab. */
function destination(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return null;
  return url.pathname + url.search;
}

export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = search ? `${pathname}?${search}` : pathname;
  /** The page we are leaving; null = not going anywhere. */
  const [leaving, setLeaving] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  // arrived: the address changed
  if (leaving !== null && leaving !== here) setLeaving(null);
  const pending = leaving === here;

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const to = destination(event);
      if (to === null || to === window.location.pathname + window.location.search) return;
      setSlow(false);
      setLeaving(here);
    };
    // before the link's own click handler, which stops the event
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [here]);

  useEffect(() => {
    if (!pending) return;
    const timers = [
      window.setTimeout(() => setSlow(true), slowAfterMs),
      window.setTimeout(() => setLeaving(null), giveUpAfterMs),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [pending]);

  if (!pending) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60]">
      <div aria-hidden className="h-[3px] origin-left animate-nav-progress bg-brand-gradient" />
      <p
        role="status"
        className={
          slow
            ? "mx-auto mt-2 w-max max-w-[92vw] rounded-full border border-border-strong bg-surface-elevated px-4 py-2 text-sm shadow-lg"
            : "sr-only"
        }
      >
        {slow ? "Slow connection, still loading the page…" : "Loading"}
      </p>
    </div>
  );
}
