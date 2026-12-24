import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { appHref } from "@config/app";
import { inviteConfig } from "@config/beta";
import { siteConfig } from "@config/site";
import { normalizeInviteCode, normalizeReferralCode } from "@/lib/beta";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { track } from "@/server/analytics";
import { redeemInviteCode } from "@/server/invites";
import { recordReferral } from "@/server/referrals";

// The /invite/<code> and /r/<code> links. Signed out: the code is remembered in a cookie for
// `inviteConfig.cookieDays` and the visitor goes to sign-up; completeOnboarding() uses it
// (invite: adds the credits; referral: records the friend). Signed in: an invite opens the
// Billing page with the code filled in; a referral link only opens the app (existing accounts
// can't be referred).

type LinkKind = "invite" | "referral";

export async function handleBetaLink(request: Request, kind: LinkKind, rawCode: string) {
  const code = kind === "invite" ? normalizeInviteCode(rawCode) : normalizeReferralCode(rawCode);
  const to = (path: string) => new URL(path, request.url);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) {
    const target =
      kind === "invite" && code
        ? `${appHref("billing")}?invite=${encodeURIComponent(code)}#invite`
        : siteConfig.auth.app.href;
    return NextResponse.redirect(to(target), 303);
  }

  const response = NextResponse.redirect(to(siteConfig.auth.signup.href), 303);
  if (code) {
    response.cookies.set(inviteConfig.cookies[kind], code, {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(request.url).protocol === "https:",
      path: "/",
      maxAge: inviteConfig.cookieDays * 24 * 60 * 60,
    });
  }
  return response;
}

/** The codes remembered from /invite and /r links before sign-up (for the sign-up page note). */
export async function signupCodes() {
  const store = await cookies();
  return {
    invite: normalizeInviteCode(store.get(inviteConfig.cookies.invite)?.value),
    referral: normalizeReferralCode(store.get(inviteConfig.cookies.referral)?.value),
  };
}

/**
 * At the end of onboarding (a server action): uses the remembered codes once and forgets them.
 * The invite code adds its bonus credits; the referral is recorded only for a new person (the
 * workspace got the free trial). Never throws: onboarding must not fail because of a code.
 */
export async function applySignupCodes(input: {
  userId: string;
  workspaceId: string;
  trialGranted: boolean;
}) {
  const { invite, referral } = await signupCodes();
  const store = await cookies();
  store.delete(inviteConfig.cookies.invite);
  store.delete(inviteConfig.cookies.referral);

  if (invite) {
    const result = await redeemInviteCode({ ...input, code: invite });
    if ("error" in result) console.warn(`Invite code at onboarding not used: ${result.error}`);
    else {
      await track({
        event: "invite_redeemed",
        userId: input.userId,
        properties: { credits: result.credits, at: "onboarding" },
      });
    }
  }
  if (referral && input.trialGranted) {
    await recordReferral({ code: referral, workspaceId: input.workspaceId, userId: input.userId });
  }
}
