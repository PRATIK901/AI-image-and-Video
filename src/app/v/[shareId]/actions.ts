"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { reportLimits, reportReasonIds } from "@config/safety";
import { fileShareReport, ReportError } from "@/server/reports";

// "Report this ad" on the public share page. Anyone may report (no sign-in), so the input is
// checked here and the limits by the database (file_ad_report). `website` is a trap field
// people never see: bots that fill it are thanked and ignored.

export type ReportResult = { ok: true } | { error: string };

const reportSchema = z.object({
  shareId: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/),
  variantId: z.uuid().nullable(),
  reason: z.enum(reportReasonIds),
  details: z.string().trim().max(reportLimits.detailsChars),
  email: z.email("Please enter a real email address, so we can follow up.").max(320),
  website: z.string().max(0).optional(),
});

/** The visitor's IP: the first address of x-forwarded-for (set by Vercel), else x-real-ip. */
async function visitorIp() {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || list.get("x-real-ip") || null;
}

export async function reportAd(input: z.input<typeof reportSchema>): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    if (parsed.error.issues.some((issue) => issue.path[0] === "website")) return { ok: true };
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { shareId, variantId, reason, details, email } = parsed.data;
  try {
    await fileShareReport({ shareId, variantId, reason, details, email, ip: await visitorIp() });
    return { ok: true };
  } catch (error) {
    if (error instanceof ReportError) return { error: error.message };
    console.error("Report failed:", error);
    return { error: "Couldn't send the report. Please try again." };
  }
}
