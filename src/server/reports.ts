import "server-only";

import { createHmac } from "node:crypto";
import { reportReasons, type ReportReasonId } from "@config/safety";
import { siteConfig } from "@config/site";
import { escapeHtml, sendEmail } from "@/lib/email";
import { publicEnv, serverEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// "Report this ad" on the public share page (/v/<share id>): the report is saved through the
// Postgres function file_ad_report() (checks the link, the version and the limits) and the admin
// gets an email (ADMIN_EMAIL). Visitors aren't signed in, so this runs with the service role;
// their IP is kept only as a keyed hash (for the limits), never in clear.

export type ShareReport = {
  shareId: string;
  variantId: string | null;
  reason: ReportReasonId;
  details: string;
  email: string;
  /** The visitor's IP address (from the request), or null. */
  ip: string | null;
};

export class ReportError extends Error {
  constructor(
    message: string,
    readonly code: "AD_NOT_FOUND" | "TOO_MANY_REPORTS" | "SAVE_FAILED",
  ) {
    super(message);
    this.name = "ReportError";
  }
}

/** A keyed hash of the IP (the raw address is never stored). */
export const hashIp = (ip: string) =>
  createHmac("sha256", serverEnv.WEBHOOK_SECRET).update(`report-ip:${ip}`).digest("hex");

export const shareUrl = (shareId: string) =>
  new URL(`/v/${shareId}`, publicEnv.NEXT_PUBLIC_APP_URL).toString();

/** Saves the report and emails the admin (a failed email is logged; the report stays saved). */
export async function fileShareReport(report: ShareReport) {
  // null is allowed for the version and the IP hash (the generated types don't know that)
  const { data: id, error } = await createSupabaseAdminClient().rpc("file_ad_report", {
    p_share_id: report.shareId,
    p_variant_id: report.variantId as string,
    p_reason: report.reason,
    p_details: report.details,
    p_email: report.email,
    p_ip_hash: (report.ip ? hashIp(report.ip) : null) as string,
    p_content_url: shareUrl(report.shareId),
  });
  if (error) {
    if (/TOO_MANY_REPORTS/.test(error.message)) {
      throw new ReportError(
        "Thanks — we've already received several reports. Please try again later.",
        "TOO_MANY_REPORTS",
      );
    }
    if (/AD_NOT_FOUND|VERSION_NOT_FOUND/.test(error.message)) {
      throw new ReportError("This ad isn't shared any more.", "AD_NOT_FOUND");
    }
    console.error("Report not saved:", error.message);
    throw new ReportError("Couldn't send the report. Please try again.", "SAVE_FAILED");
  }

  try {
    await sendEmail(reportEmail(String(id), report));
  } catch (cause) {
    console.error(`Report ${id}: admin email failed`, cause);
  }
  return { id: String(id) };
}

/** The admin's email about a new report (plain facts; review it in Supabase → reports). */
export function reportEmail(id: string, report: ShareReport) {
  const reason = reportReasons.find((item) => item.id === report.reason)?.label ?? report.reason;
  const url = shareUrl(report.shareId);
  const lines = [
    `Reason: ${reason}`,
    `Ad: ${url}`,
    `Version: ${report.variantId ?? "not chosen"}`,
    `Reported by: ${report.email}`,
    `Details: ${report.details || "(none)"}`,
    `Report id: ${id} (Supabase → Table Editor → reports)`,
  ];
  return {
    to: serverEnv.ADMIN_EMAIL,
    subject: `[${siteConfig.name}] Ad reported: ${reason}`,
    text: lines.join("\n"),
    html: `<p>A shared ad was reported.</p><ul>${lines
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("")}</ul>`,
  };
}
