"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { declarations, onboardingContent } from "@config/onboarding";
import { freeTrial } from "@config/pricing";
import { currencyForCountry, siteConfig } from "@config/site";
import { loginHref, safeNextPath } from "@/lib/redirects";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { onboardingSchema, type OnboardingInput } from "@/lib/validation/onboarding";
import { getCurrentUser } from "@/server/account";

const ipAddress = z.union([z.ipv4(), z.ipv6()]);

/**
 * Last onboarding step. In ONE database transaction (complete_onboarding): saves the profile
 * and the accepted declarations (with IP + browser, as proof), creates the workspace with the
 * user as owner, and adds the free-trial credits. Then goes to `next` (e.g. /app?url=…).
 */
export async function completeOnboarding(
  input: OnboardingInput,
  next: string,
): Promise<{ error: string }> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await getCurrentUser();
  if (!user) redirect(loginHref(siteConfig.auth.onboarding.href));

  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = ipAddress.safeParse(forwardedFor);
  const values = parsed.data;

  // Admin client: the function adds credits, so only the server may call it.
  const { error } = await createSupabaseAdminClient().rpc("complete_onboarding", {
    p_user_id: user.id,
    p_full_name: values.fullName,
    p_job_role: values.jobRole,
    p_workspace_name: values.brandName,
    p_country: values.country,
    p_currency: currencyForCountry(values.country),
    p_category: values.category,
    p_declarations: declarations.map(({ kind, version }) => ({ kind, version })),
    p_trial_credits: freeTrial.credits,
    p_ip: ip.success ? ip.data : undefined,
    p_user_agent: requestHeaders.get("user-agent")?.slice(0, 500) ?? undefined,
  });
  if (error) {
    console.error("complete_onboarding failed:", error.message);
    return { error: onboardingContent.failed };
  }
  redirect(safeNextPath(next));
}
