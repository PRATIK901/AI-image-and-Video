import { isDisposableEmailDomain } from "disposable-email-domains-js";

// Email rules for sign-up and free trials (no network: the disposable list ships with the
// package disposable-email-domains-js, from github.com/disposable-email-domains; `npm update`
// brings new domains).

export const DISPOSABLE_EMAIL_MESSAGE =
  "Temporary (disposable) email addresses can't be used. Please use your work or personal email, or continue with Google.";

/** The part after the @, lower case ("" when there is none). */
export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at < 0
    ? ""
    : email
        .slice(at + 1)
        .trim()
        .toLowerCase();
}

/** True for throwaway inboxes like mailinator.com (and their subdomains). */
export function isDisposableEmail(email: string): boolean {
  const domain = emailDomain(email);
  return domain !== "" && isDisposableEmailDomain(domain);
}

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * One inbox, one spelling, so a free trial can't be taken twice with the same mailbox:
 * lower case, "+anything" removed (name+ads@ → name@), and for Gmail the dots too
 * (n.a.m.e@googlemail.com → name@gmail.com).
 */
export function normalizeEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.lastIndexOf("@");
  if (at < 0) return clean;
  let local = clean.slice(0, at).split("+")[0]!;
  let domain = clean.slice(at + 1);
  if (GMAIL_DOMAINS.has(domain)) {
    local = local.replaceAll(".", "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}
