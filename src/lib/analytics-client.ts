import type { PostHog } from "posthog-js";
import { signedOutCookie } from "@config/analytics";
import { cleanUrlProperties } from "@/lib/analytics-url";
import { readConsent } from "@/lib/consent";
import { publicEnv } from "@/lib/public-env";

// PostHog in the browser. Loaded only when the visitor accepted analytics in the cookie banner
// (and NEXT_PUBLIC_POSTHOG_KEY is set): before that, no PostHog code downloads and nothing is
// sent. It records page views (the funnel's "visit" step) and links this browser to the
// signed-in user (identifyUser). Product events (signup, ad_ready, …) are sent by the server:
// src/server/analytics.ts.

let loading: Promise<PostHog | null> | null = null;

function load(): Promise<PostHog | null> {
  const key = publicEnv.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return Promise.resolve(null);
  loading ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(key, {
        api_host: publicEnv.NEXT_PUBLIC_POSTHOG_HOST,
        defaults: "2026-08-30",
        // only people who signed in get a profile; anonymous visitors are counted, not profiled
        person_profiles: "identified_only",
        // no click recording, session videos, surveys or heatmaps: page views + our own events
        autocapture: false,
        disable_session_recording: true,
        disable_surveys: true,
        capture_heatmaps: false,
        capture_dead_clicks: false,
        capture_exceptions: false,
        // advertising ids (gclid, fbclid, …) are removed from addresses; other query values too
        mask_personal_data_properties: true,
        // its cookie belongs to this address only, so "Only necessary" can delete it
        cross_subdomain_cookie: false,
        // no feature flags or remote settings: everything is set here (and the flags request
        // would carry the visitor's first address uncleaned)
        advanced_disable_flags: true,
        capture_performance: false,
        // every address in the event (and in its person fields) loses its query values
        before_send: (event) => event && cleanUrlProperties(event),
      });
      return posthog;
    })
    .catch((error: unknown) => {
      console.warn("Analytics didn't load:", error);
      loading = null;
      return null;
    });
  return loading;
}

/** Starts analytics if this browser said yes (call on every page load and after a "yes"). */
export function startAnalytics() {
  if (readConsent() !== "granted") return;
  void load().then((posthog) => {
    forgetUserIfSignedOut();
    // a "no" earlier on this page turned it off; a new "yes" turns it on
    if (posthog?.has_opted_out_capturing()) {
      posthog.set_config({ disable_persistence: false });
      posthog.opt_in_capturing();
    }
  });
}

/** "Only necessary" after a "yes": stops sending and deletes PostHog's cookie and saved data. */
export function stopAnalytics() {
  if (!loading) return;
  void loading.then((posthog) => {
    posthog?.opt_out_capturing();
    posthog?.reset();
    // PostHog deletes its own cookie and storage when it may no longer keep them…
    posthog?.set_config({ disable_persistence: true });
    // …and anything left over (all PostHog names start with "ph_" or "__ph_")
    const isPostHog = (name: string) => name.startsWith("ph_") || name.startsWith("__ph_");
    for (const item of document.cookie.split("; ")) {
      const name = item.split("=")[0] ?? "";
      if (isPostHog(name)) document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
    for (const storage of [localStorage, sessionStorage]) {
      for (const name of Object.keys(storage)) if (isPostHog(name)) storage.removeItem(name);
    }
  });
}

/** Links this browser's visits to the signed-in user (our user id only, never the email). */
export function identifyUser(userId: string) {
  if (readConsent() !== "granted") return;
  void load().then((posthog) => {
    if (posthog && posthog.get_distinct_id() !== userId) posthog.identify(userId);
  });
}

/**
 * After signing out (the sign-out action leaves a short-lived cookie): the next visitor on this
 * browser starts as a new anonymous visitor. Checked at page load and at every navigation.
 */
export function forgetUserIfSignedOut() {
  const prefix = `${signedOutCookie.name}=`;
  if (!document.cookie.split("; ").some((item) => item.startsWith(prefix))) return;
  // not loaded yet: startAnalytics() checks again once it is (the cookie expires by itself)
  if (!loading) return;
  void loading.then((posthog) => {
    if (!posthog) return;
    posthog.reset();
    document.cookie = `${signedOutCookie.name}=; Path=/; Max-Age=0; SameSite=Lax`;
  });
}
