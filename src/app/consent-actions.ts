"use server";

import { parseConsent } from "@/lib/consent";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/account";
import { saveProfileConsent } from "@/server/consent";

// The cookie banner's buttons (src/components/consent/consent-banner.tsx). The browser saves
// the answer in its cookie itself; this also saves it on the profile of a signed-in person, so
// events the server sends later (an ad finished) follow the same answer. Signed-out visitors:
// their answer is copied to the profile when they sign in (afterSignInPath).

export async function saveConsentChoice(value: string): Promise<{ ok: true } | { error: string }> {
  const choice = parseConsent(value);
  if (!choice) return { error: "Unknown choice." };
  const user = await getCurrentUser();
  if (!user) return { ok: true };
  await saveProfileConsent(await createSupabaseServerClient(), user.id, choice);
  return { ok: true };
}
