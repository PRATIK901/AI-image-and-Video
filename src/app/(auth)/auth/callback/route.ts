import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@config/site";
import { safeNextPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { afterSignInPath } from "@/server/account";

// /auth/callback — Supabase sends the user back here with a one-time `code`, after Google
// (via=google) or after a click on the sign-in link in the email (via=email).
// We swap it for a session cookie, then continue to onboarding or `next`.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      const method = searchParams.get("via") === "google" ? "google" : "email";
      const path = await afterSignInPath(supabase, data.user.id, next, method);
      return NextResponse.redirect(new URL(path, request.url));
    }
  }

  // Cancelled at Google, or an email link that expired, was used already or was opened in
  // another browser (the link only works where the code was requested).
  const login = new URL(siteConfig.auth.login.href, request.url);
  login.searchParams.set("error", searchParams.get("via") === "email" ? "link" : "google");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
