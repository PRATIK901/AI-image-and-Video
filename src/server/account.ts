import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { siteConfig } from "@config/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginHref, onboardingHref } from "@/lib/redirects";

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
    .select("full_name, onboarded_at, default_workspace_id")
    .eq("id", userId)
    .maybeSingle();
  return data;
});

/** For pages that need a finished account: signs in / onboards first if needed. */
export async function requireOnboardedUser() {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref(siteConfig.auth.app.href));
  const profile = await getProfile(user.id);
  if (!profile?.onboarded_at || !profile.default_workspace_id) {
    redirect(onboardingHref(siteConfig.auth.app.href));
  }
  return { user, profile, workspaceId: profile.default_workspace_id };
}

/** Name, currency and credit balance of the user's current workspace. */
export const getWorkspaceSummary = cache(async (workspaceId: string) => {
  const supabase = await createSupabaseServerClient();
  const [workspace, balance] = await Promise.all([
    supabase.from("workspaces").select("name, currency").eq("id", workspaceId).single(),
    supabase
      .from("workspace_credit_balance")
      .select("balance")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);
  return {
    name: workspace.data?.name ?? "",
    currency: workspace.data?.currency ?? siteConfig.defaultCurrency,
    credits: balance.data?.balance ?? 0,
  };
});

/** Right after signing in: new users go to onboarding first, everyone else to `next`. */
export async function afterSignInPath(supabase: ServerClient, userId: string, next: string) {
  const { data } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", userId)
    .maybeSingle();
  return data?.onboarded_at ? next : onboardingHref(next);
}
