import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { countries } from "@config/onboarding";
import { OnboardingWizard } from "@/components/auth/onboarding-wizard";
import { AnalyticsIdentify } from "@/components/consent/analytics-identify";
import { loginHref, onboardingHref, safeNextPath } from "@/lib/redirects";
import { getCurrentUser, getProfile } from "@/server/account";

/** Visitor's country from Vercel's header, if it's in our list (India otherwise, e.g. locally). */
async function guessCountry(): Promise<string> {
  const code = (await headers()).get("x-vercel-ip-country")?.toUpperCase();
  return countries.some((country) => country.code === code) && code ? code : "IN";
}

// Checks the user, skips finished accounts, and pre-fills the wizard. Rendered inside <Suspense>.
export async function OnboardingContent({
  searchParams,
}: {
  searchParams: PageProps<"/onboarding">["searchParams"];
}) {
  const next = safeNextPath((await searchParams).next);
  const user = await getCurrentUser();
  if (!user) redirect(loginHref(onboardingHref(next)));

  const profile = await getProfile(user.id);
  if (profile?.onboarded_at) redirect(next);

  return (
    <>
      <AnalyticsIdentify userId={user.id} />
      <OnboardingWizard
        next={next}
        email={user.email}
        defaults={{
          fullName: profile?.full_name ?? "",
          country: await guessCountry(),
        }}
      />
    </>
  );
}
