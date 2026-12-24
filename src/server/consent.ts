import "server-only";

import { cookies } from "next/headers";
import { consentCookie, type ConsentChoice } from "@config/analytics";
import { parseConsent } from "@/lib/consent";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// The cookie banner's answer on the person's profile, where the server reads it for events sent
// without a browser (src/server/analytics.ts). Written with the user's own client: people may
// change only these two columns of their own profile (column grant + "update self" policy).

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** The answer saved in this browser's cookie, or null. */
export async function cookieConsent(): Promise<ConsentChoice | null> {
  return parseConsent((await cookies()).get(consentCookie.name)?.value);
}

/** Saves the answer on the profile (unless it is already the saved one). */
export async function saveProfileConsent(
  supabase: ServerClient,
  userId: string,
  choice: ConsentChoice,
  saved?: string | null,
) {
  if (saved === choice) return;
  const { error } = await supabase
    .from("profiles")
    .update({ analytics_consent: choice, analytics_consent_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) console.error("Couldn't save the analytics choice:", error.message);
}
