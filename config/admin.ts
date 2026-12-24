// Admin panel (/admin) settings. Not secrets: change them here.

export const adminConfig = {
  /**
   * ₹ per US dollar, to show our provider costs (paid in USD) and USD payments in rupees on
   * the overview. Update it now and then (we used ~₹88/$ in CLAUDE.md §4 on 2026-12-17).
   */
  usdToInr: 88,
  /** Unfinished jobs older than this count as "stuck" (the job cron checks them after 15 min). */
  stuckAfterMinutes: 15,
  /** How many days the overview charts show. */
  chartDays: 30,
  /** Rows per page in the admin lists. */
  pageSize: 50,
} as const;

/** The admin panel's sections, in menu order. */
export const adminNav = [
  { id: "overview", label: "Overview", href: "/admin" },
  { id: "users", label: "Users", href: "/admin/users" },
  { id: "jobs", label: "Jobs", href: "/admin/jobs" },
  { id: "models", label: "Models", href: "/admin/models" },
  { id: "reports", label: "Reports", href: "/admin/reports" },
  { id: "billing", label: "Billing", href: "/admin/billing" },
  { id: "emails", label: "Emails", href: "/admin/emails" },
  { id: "feedback", label: "Feedback", href: "/admin/feedback" },
  { id: "messages", label: "Contact messages", href: "/admin/messages" },
  { id: "invites", label: "Invite codes", href: "/admin/invites" },
  { id: "audit", label: "Audit log", href: "/admin/audit" },
] as const;

export type AdminSection = (typeof adminNav)[number]["id"];

/** The address of an admin section (with an optional query). */
export function adminHref(section: AdminSection, query?: Record<string, string | undefined>) {
  const base = adminNav.find((item) => item.id === section)!.href;
  const params = new URLSearchParams(
    Object.entries(query ?? {}).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  return params ? `${base}?${params}` : base;
}

/** Reasons an admin can pick when suspending someone (they see this text). */
export const suspendReasons = [
  "Broke the acceptable use policy",
  "Payment fraud or chargeback",
  "Spam or abuse of the free trial",
  "Asked us to close the account",
] as const;
