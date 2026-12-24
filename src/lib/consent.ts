import { consentCookie, type ConsentChoice } from "@config/analytics";

// The visitor's answer to the cookie banner, kept in a first-party cookie so the browser and
// the server read the same answer. "granted" = PostHog analytics on; "denied" or no answer =
// off. Error reports (Sentry) don't depend on it: they carry no personal data.

/** The choice in a cookie value, or null (no answer yet, or an unknown value). */
export function parseConsent(value: string | null | undefined): ConsentChoice | null {
  return value === "granted" || value === "denied" ? value : null;
}

/** The `document.cookie` line that saves a choice for `consentCookie.maxAgeDays`. */
export function consentCookieLine(choice: ConsentChoice, secure: boolean): string {
  const maxAge = consentCookie.maxAgeDays * 24 * 60 * 60;
  return `${consentCookie.name}=${choice}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** The choice saved in this browser (browser only). */
export function readConsent(): ConsentChoice | null {
  const prefix = `${consentCookie.name}=`;
  const part = document.cookie.split("; ").find((item) => item.startsWith(prefix));
  return parseConsent(part?.slice(prefix.length));
}

const CHANGE_EVENT = "consent-change";
const OPEN_EVENT = "consent-open";

/** Saves the choice in this browser and tells the page (analytics start or stop). */
export function writeConsent(choice: ConsentChoice) {
  document.cookie = consentCookieLine(choice, location.protocol === "https:");
  window.dispatchEvent(new CustomEvent<ConsentChoice>(CHANGE_EVENT, { detail: choice }));
}

/** Calls `listener` whenever the choice changes in this tab; returns the "stop" function. */
export function onConsentChange(listener: (choice: ConsentChoice) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<ConsentChoice>).detail);
  window.addEventListener(CHANGE_EVENT, handle);
  return () => window.removeEventListener(CHANGE_EVENT, handle);
}

/** "Cookie settings" (footer): shows the banner again. */
export function openConsentBanner() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onConsentBannerOpen(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
