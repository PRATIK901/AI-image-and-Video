// Safety choices (Prompt 36): the visible "AI-generated" label default, the "Report this ad"
// form on public share pages, and custom presenters (not offered yet).
// The report reasons are also a database enum (public.report_reason): change both.

/** Countries where the visible "AI-generated" label starts switched on (India's IT Rules 2026). */
export const aiLabelOnByDefault = ["IN"] as const;

/**
 * Should a new ad show the visible label by default? On for India (by the workspace's country;
 * when it's unknown, INR billing means India).
 */
export function visibleAiLabelDefault(workspace: { country: string | null; currency: string }) {
  if (workspace.country) {
    return (aiLabelOnByDefault as readonly string[]).includes(workspace.country);
  }
  return workspace.currency === "INR";
}

export const reportReasons = [
  { id: "misleading_claims", label: "Misleading or false claims (health, money, results)" },
  { id: "impersonation", label: "Uses a real person or pretends to be someone" },
  { id: "sexual_content", label: "Sexual or adult content" },
  { id: "hate_or_harassment", label: "Hate, harassment or violence" },
  { id: "copyright", label: "Copies someone else's work or brand" },
  { id: "other", label: "Something else" },
] as const;

export type ReportReasonId = (typeof reportReasons)[number]["id"];
export const reportReasonIds = reportReasons.map((reason) => reason.id) as [
  ReportReasonId,
  ...ReportReasonId[],
];

export const reportLimits = {
  /** Letters in "Details". (How many reports: 5 an hour per visitor, 30 a day per ad, set in
   * the database function file_ad_report().) */
  detailsChars: 1000,
} as const;

/** Custom presenters (your own face): off until consent verification exists (CLAUDE.md §7.5). */
export const customPresenters = {
  title: "Your own presenter",
  status: "Coming soon with consent verification",
  description:
    "Using a real person's face needs their signed consent, which we'll verify before anything is made. Until then, every presenter is an AI-generated person.",
} as const;
