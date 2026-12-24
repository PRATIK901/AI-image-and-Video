import "server-only";

import { referralPath } from "@config/beta";
import { bonusCredits } from "@config/pricing";
import { siteConfig } from "@config/site";
import { newReferralCode, normalizeReferralCode } from "@/lib/beta";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { track } from "@/server/analytics";

// Referrals: each workspace has a link (/r/<code>). A new person who signs up through it is
// recorded at onboarding (record_referral, only when they got the free trial); after their
// first finished ad both workspaces get bonusCredits.referral (reward_referral, once). All
// credit changes happen in those Postgres functions.

const db = () => createSupabaseAdminClient();

/** The workspace's referral link (makes the code the first time). */
export async function getReferralLink(workspaceId: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data, error } = await db().rpc("ensure_referral_code", {
      p_workspace_id: workspaceId,
      p_candidate: newReferralCode(),
    });
    if (!error && data) return new URL(referralPath(data), siteConfig.url).toString();
    // 23505 = another workspace has this code: try a new one
    if (error?.code !== "23505")
      throw new Error(`Couldn't make a referral link: ${error?.message}`);
  }
  throw new Error("Couldn't make a unique referral link.");
}

/** How the workspace's referrals are doing (counts only: never who the friends are). */
export async function getReferralStats(workspaceId: string) {
  const { data, error } = await db()
    .from("referrals")
    .select("status, referrer_ledger_id")
    .eq("referrer_workspace_id", workspaceId);
  if (error) throw new Error(`Couldn't read referrals: ${error.message}`);
  const rewarded = data.filter((row) => row.referrer_ledger_id !== null).length;
  return {
    joined: data.length,
    waiting: data.filter((row) => row.status === "pending").length,
    rewarded,
    creditsEarned: rewarded * bonusCredits.referral,
    rewardsLeft: Math.max(0, bonusCredits.maxReferralRewards - rewarded),
  };
}

/** At onboarding: the new workspace came through a referral link. Never throws. */
export async function recordReferral(input: { code: string; workspaceId: string; userId: string }) {
  const code = normalizeReferralCode(input.code);
  if (!code) return;
  const { data, error } = await db().rpc("record_referral", {
    p_code: code,
    p_referred_workspace_id: input.workspaceId,
    p_referred_user_id: input.userId,
  });
  if (error) console.error("Referral not recorded:", error.message);
  else if (data !== "recorded") console.warn(`Referral not recorded: ${data}`);
}

/**
 * After a version of an ad finished: if the ad's workspace was referred and this is its first
 * finished ad, both sides get their bonus. Safe to call many times (the function rewards once).
 * Never throws.
 */
export async function rewardReferralForAd(projectId: string) {
  try {
    const { data: project } = await db()
      .from("ad_projects")
      .select("workspace_id, created_by")
      .eq("id", projectId)
      .maybeSingle();
    if (!project) return;
    const { data: rewarded, error } = await db().rpc("reward_referral", {
      p_referred_workspace_id: project.workspace_id,
      p_credits: bonusCredits.referral,
      p_max_rewards: bonusCredits.maxReferralRewards,
    });
    if (error) throw new Error(error.message);
    if (rewarded && project.created_by) {
      await track({
        event: "referral_rewarded",
        userId: project.created_by,
        once: `referral_rewarded:${project.workspace_id}`,
        properties: { credits: bonusCredits.referral },
      });
    }
  } catch (cause) {
    console.error(`Referral reward for ad ${projectId} failed:`, cause);
  }
}
