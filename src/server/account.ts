import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { siteConfig } from "@config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginHref, onboardingHref } from "@/lib/redirects";
import { track } from "@/server/analytics";
import { cookieConsent, saveProfileConsent } from "@/server/consent";

// Who is signed in, and their profile / workspace. `cache` = asked once per request, even when
// several components need it. All of these read cookies: call them inside <Suspense>.

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** The signed-in user (checked against Supabase's signing keys), or null. */
export const getCurrentUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return { id: data.claims.sub, email: data.claims.email ?? "" };
});

export const getProfile = cache(async (userId: string) => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "full_name, onboarded_at, default_workspace_id, suspended_at, whats_new_seen, created_at",
    )
    .eq("id", userId)
    .maybeSingle();
  return data;
});

/**
 * For pages and actions that need a finished account: signs in / onboards first if needed.
 * Suspended people (set in /admin/users) go to the "account suspended" page.
 */
export async function requireOnboardedUser() {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref(siteConfig.auth.app.href));
  const profile = await getProfile(user.id);
  if (profile?.suspended_at) redirect(siteConfig.auth.suspended.href);
  if (!profile?.onboarded_at || !profile.default_workspace_id) {
    redirect(onboardingHref(siteConfig.auth.app.href));
  }
  return { user, profile, workspaceId: profile.default_workspace_id };
}

/**
 * Right after signing in: new users go to onboarding first, everyone else to `next`. Also copies
 * this browser's cookie-banner answer to the profile, and counts a "signup" for a new account
 * (a second sign-in before onboarding counts again: PostHog funnels count each person once).
 */
export async function afterSignInPath(
  supabase: ServerClient,
  userId: string,
  next: string,
  method: "google" | "email",
) {
  const { data } = await supabase
    .from("profiles")
    .select("onboarded_at, analytics_consent")
    .eq("id", userId)
    .maybeSingle();
  const choice = await cookieConsent();
  if (choice) await saveProfileConsent(supabase, userId, choice, data?.analytics_consent);
  if (!data?.onboarded_at) await track({ event: "signup", userId, properties: { method } });
  return data?.onboarded_at ? next : onboardingHref(next);
}
