import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@config/site";
import { safeNextPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { afterSignInPath } from "@/server/account";

// /auth/callback — Google (through Supabase) sends the user back here with a one-time `code`.
// We swap it for a session cookie, then continue to onboarding or `next`.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      const path = await afterSignInPath(supabase, data.user.id, next);
      return NextResponse.redirect(new URL(path, request.url));
    }
  }

  // Cancelled at Google, expired link, or opened in another browser.
  const login = new URL(siteConfig.auth.login.href, request.url);
  login.searchParams.set("error", "google");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
