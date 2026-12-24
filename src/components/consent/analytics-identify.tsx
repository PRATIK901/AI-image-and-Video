"use client";

import { useEffect } from "react";
import { identifyUser } from "@/lib/analytics-client";
import { onConsentChange } from "@/lib/consent";

/**
 * Signed-in pages (/app, onboarding): links this browser's visits to the person in PostHog, so
 * the funnel connects "visited the site" with "signed up" and "made an ad". Only with the
 * visitor's "yes" in the cookie banner (now, or when they say yes later on this page).
 */
export function AnalyticsIdentify({ userId }: { userId: string }) {
  useEffect(() => {
    identifyUser(userId);
    return onConsentChange((choice) => {
      if (choice === "granted") identifyUser(userId);
    });
  }, [userId]);
  return null;
}
