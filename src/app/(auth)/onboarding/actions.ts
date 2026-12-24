"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { trialLimits } from "@config/limits";
import { declarations, onboardingContent } from "@config/onboarding";
import { freeTrial } from "@config/pricing";
import { currencyForCountry, siteConfig } from "@config/site";
import { DISPOSABLE_EMAIL_MESSAGE, isDisposableEmail, normalizeEmail } from "@/lib/email-rules";
import { loginHref, safeNextPath } from "@/lib/redirects";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { onboardingSchema, type OnboardingInput } from "@/lib/validation/onboarding";
import { getCurrentUser } from "@/server/account";
import { track } from "@/server/analytics";
import { applySignupCodes } from "@/server/beta-links";
import { sendWelcomeEmail } from "@/server/notifications";
import { keyedHash, requestIp } from "@/server/visitor";

export type OnboardingResult = { error: string } | { notice: string; next: string };

/**
 * Last onboarding step. In ONE database transaction (complete_onboarding): saves the profile
 * and the accepted declarations (with IP + browser, as proof), creates the workspace with the
 * user as owner, and adds the free-trial credits — once per person (email / Google account) and
 * at most `trialLimits.perIpPerDay` per IP a day. Then goes to `next` (e.g. /app?url=…), or,
 * when the trial was refused, says so first.
 */
export async function completeOnboarding(
  input: OnboardingInput,
  next: string,
): Promise<OnboardingResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await getCurrentUser();
  if (!user) redirect(loginHref(siteConfig.auth.onboarding.href));

  // The account as Supabase knows it (verified email, linked Google account).
  const admin = createSupabaseAdminClient();
  const { data: account, error: accountError } = await admin.auth.admin.getUserById(user.id);
  if (accountError || !account.user.email) {
    console.error("Onboarding: couldn't load the account:", accountError?.message);
    return { error: onboardingContent.failed };
  }
  const email = account.user.email;
  if (isDisposableEmail(email)) return { error: DISPOSABLE_EMAIL_MESSAGE };
  const google = account.user.identities?.find((identity) => identity.provider === "google");

  const requestHeaders = await headers();
  const ip = await requestIp();
  const values = parsed.data;

  // Admin client: the function adds credits, so only the server may call it.
  const { data, error } = await admin.rpc("complete_onboarding", {
    p_user_id: user.id,
    p_full_name: values.fullName,
    p_job_role: values.jobRole,
    p_workspace_name: values.brandName,
    p_country: values.country,
    p_currency: currencyForCountry(values.country),
    p_category: values.category,
    p_declarations: declarations.map(({ kind, version }) => ({ kind, version })),
    p_trial_credits: freeTrial.credits,
    p_email_hash: keyedHash("trial-email", normalizeEmail(email)),
    // null is allowed (no Google account / no IP); the generated types only say string
    p_google_hash: (google ? keyedHash("trial-google", google.id) : null) as string,
    p_ip_hash: (ip ? keyedHash("trial-ip", ip) : null) as string,
    p_max_trials_per_ip: trialLimits.perIpPerDay,
    p_ip: ip ?? undefined,
    p_user_agent: requestHeaders.get("user-agent")?.slice(0, 500) ?? undefined,
  });
  const result = data?.[0];
  if (error || !result) {
    console.error("complete_onboarding failed:", error?.message);
    return { error: onboardingContent.failed };
  }
  // codes from an /invite or /r link before sign-up (bonus credits, referral); never throws
  await applySignupCodes({
    userId: user.id,
    workspaceId: result.workspace_id,
    trialGranted: result.trial_granted,
  });
  // welcome email (queued, sent after the response; never blocks onboarding)
  await sendWelcomeEmail({
    userId: user.id,
    fullName: values.fullName,
    workspaceId: result.workspace_id,
    workspaceName: values.brandName,
    trialGranted: result.trial_granted,
  });
  await track({
    event: "onboarding_complete",
    userId: user.id,
    properties: {
      category: values.category,
      country: values.country,
      job_role: values.jobRole,
      trial: result.trial_granted,
    },
  });
  const refusal = result.trial_refusal as keyof typeof onboardingContent.trialRefused | null;
  if (refusal && refusal in onboardingContent.trialRefused) {
    return { notice: onboardingContent.trialRefused[refusal], next: safeNextPath(next) };
  }
  redirect(safeNextPath(next));
}
