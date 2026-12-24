"use server";

import type { AuthError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signedOutCookie } from "@config/analytics";
import { authContent } from "@config/onboarding";
import { siteConfig } from "@config/site";
import { DISPOSABLE_EMAIL_MESSAGE, isDisposableEmail } from "@/lib/email-rules";
import { publicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emailSchema, otpSchema } from "@/lib/validation/auth";
import { afterSignInPath } from "@/server/account";
import { signInSlowDown } from "@/server/rate-limit";

// Sign-in actions (run on the server; the forms in src/components/auth call them).
// Every input is checked again here: anyone can call a server action directly.

export type AuthActionResult = { ok: true } | { error: string } | null;

/** Plain-language message for a Supabase Auth error. */
function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a minute and try again.";
    case "captcha_failed":
      return authContent.captchaFailed;
    case "otp_expired":
      return "That code is wrong or has expired. Check the email or send a new code.";
    case "email_address_invalid":
      return "Please use a real email address.";
    case "user_banned":
      return `This account is suspended. Write to ${siteConfig.supportEmail} if you think this is a mistake.`;
    case "signup_disabled":
    case "email_provider_disabled":
      return "Email sign-in is switched off right now. Please try Google.";
    default:
      return error.status === 429
        ? "Too many attempts. Please wait a minute and try again."
        : "Something went wrong. Please try again.";
  }
}

/**
 * Where Supabase sends the browser after Google or after a click on the email's sign-in link:
 * /auth/callback?next=…&via=…. It must be in Supabase → Authentication → URL Configuration →
 * Redirect URLs, otherwise Supabase falls back to the Site URL.
 */
function callbackUrl(next: unknown, via: "google" | "email") {
  const callback = new URL(siteConfig.auth.callback.href, publicEnv.NEXT_PUBLIC_APP_URL);
  callback.searchParams.set("next", safeNextPath(next));
  callback.searchParams.set("via", via);
  return callback.toString();
}

/** Is Google switched on in Supabase (Authentication → Sign In / Providers)? */
async function isGoogleEnabled(): Promise<boolean> {
  try {
    const response = await fetch(`${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY },
      cache: "no-store",
    });
    const settings = (await response.json()) as { external?: { google?: boolean } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}

/** "Continue with Google": sends the browser to Google, which comes back to /auth/callback. */
export async function signInWithGoogle(
  _previous: AuthActionResult,
  formData: FormData,
): Promise<AuthActionResult> {
  if (!(await isGoogleEnabled())) {
    return { error: "Google sign-in isn't switched on yet. Please use your email for now." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(formData.get("next"), "google") },
  });
  if (error || !data.url) return { error: "Couldn't reach Google. Please try again." };
  redirect(data.url);
}

const captchaTokenSchema = z.string().min(1).max(4096);

/**
 * Step 1 of email sign-in: email a 6-digit code (creates the account if it's new). The email's
 * link works too (in the same browser): it goes to /auth/callback, then to `next`.
 * Refuses disposable inboxes and too many codes (per IP / per email, config/limits.ts). With a
 * Turnstile site key set, the browser's check token goes along: Supabase verifies it (its
 * CAPTCHA protection must be switched on with the matching secret key).
 */
export async function sendEmailCode(
  email: string,
  next: string,
  captchaToken?: string | null,
): Promise<AuthActionResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (isDisposableEmail(parsed.data)) return { error: DISPOSABLE_EMAIL_MESSAGE };

  const busy = await signInSlowDown(parsed.data);
  if (busy) return { error: busy.message };

  const token = captchaTokenSchema.safeParse(captchaToken);
  if (publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !token.success) {
    return { error: authContent.captchaNeeded };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: callbackUrl(next, "email"),
      captchaToken: token.success ? token.data : undefined,
    },
  });
  return error ? { error: authErrorMessage(error) } : { ok: true };
}

/** Step 2: check the code. On success, go to onboarding (new users) or `next`. */
export async function verifyEmailCode(
  email: string,
  code: string,
  next: string,
): Promise<AuthActionResult> {
  const parsedEmail = emailSchema.safeParse(email);
  const parsedCode = otpSchema.safeParse(code);
  if (!parsedEmail.success) return { error: parsedEmail.error.issues[0].message };
  if (!parsedCode.success) return { error: parsedCode.error.issues[0].message };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsedEmail.data,
    token: parsedCode.data,
    type: "email",
  });
  if (error || !data.user) {
    return { error: error ? authErrorMessage(error) : "Something went wrong. Please try again." };
  }
  redirect(await afterSignInPath(supabase, data.user.id, safeNextPath(next), "email"));
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  // tells the browser to forget this person in analytics (src/lib/analytics-client.ts)
  (await cookies()).set(signedOutCookie.name, "1", {
    path: "/",
    maxAge: signedOutCookie.maxAgeSeconds,
    sameSite: "lax",
  });
  redirect("/");
}
