import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@config/site";
import { publicEnv } from "@/lib/env";
import {
  appHomeHref,
  isProtectedPath,
  loginHref,
  onboardingHref,
  safeNextPath,
} from "@/lib/redirects";

// Proxy (called "middleware" before Next.js 16) runs before the pages in `config.matcher`:
//  1. refreshes the Supabase session cookie when it is about to expire;
//  2. signed-out visitors on /app, /admin or /onboarding → /login?next=<that page>;
//  3. signed-in users on /login or /signup → their dashboard (via onboarding if unfinished).
// This is a quick check only. Pages still verify the user themselves (src/server/account.ts).

const { auth } = siteConfig;

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        // A refreshed session is written to the request (for the page) and the response (for the browser).
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // Checks the session (refreshing it if needed). Keep this right after createServerClient.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search, searchParams } = request.nextUrl;

  if (!signedIn && isProtectedPath(pathname)) {
    return redirectTo(request, response, loginHref(`${pathname}${search}`));
  }

  if (signedIn && (pathname === auth.login.href || pathname === auth.signup.href)) {
    const next =
      pathname === auth.signup.href
        ? appHomeHref({ url: searchParams.get("url"), plan: searchParams.get("plan") })
        : safeNextPath(searchParams.get("next"));
    // /onboarding sends finished accounts straight on to `next`.
    return redirectTo(request, response, onboardingHref(next));
  }

  return response;
}

/** Redirect that keeps any refreshed session cookies. */
function redirectTo(request: NextRequest, from: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Must be written out (Next.js reads it at build time). Keep in sync with protectedPrefixes.
  matcher: ["/app/:path*", "/admin/:path*", "/onboarding", "/login", "/signup"],
};
