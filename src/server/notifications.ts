import "server-only";

import { createHash } from "node:crypto";
import { lowCreditThreshold } from "@config/billing";
import { emailRules } from "@config/emails";
import { getPlan, isPlanId, type PlanId } from "@config/pricing";
import type { Currency } from "@config/site";
import { readAdDraft } from "@/lib/ad-draft";
import { creditSchedule } from "@/lib/billing";
import { indiaDayOfMonth, periodNumber, previousIndiaMonth } from "@/lib/email-dates";
import { getPublicUrl } from "@/lib/r2";
import { scrubText } from "@/lib/scrub";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { track } from "@/server/analytics";
import { queueEmail } from "@/server/email-queue";

// When which email goes out, and to whom. Each function is safe to call from anywhere (a
// server action, webhook or cron): it never throws, and running it twice sends nothing twice
// (each email has its own key in the outbox). Sending itself: src/server/email-queue.ts.

const db = () => createSupabaseAdminClient();

/** The owners of a workspace (they get its billing and summary emails). */
async function ownersOf(workspaceId: string): Promise<string[]> {
  const { data } = await db()
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspaceId)
    .eq("role", "owner");
  return (data ?? []).map((member) => member.user_id);
}

async function workspaceName(workspaceId: string) {
  const { data } = await db().from("workspaces").select("name").eq("id", workspaceId).maybeSingle();
  return data?.name ?? null;
}

const short = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 24);

const firstName = (fullName: string | null | undefined) =>
  fullName?.trim().split(/\s+/)[0]?.slice(0, 80) || null;

async function safely(what: string, task: () => Promise<unknown>) {
  try {
    await task();
  } catch (error) {
    console.error(`Email (${what}) skipped:`, error instanceof Error ? error.message : error);
  }
}

// ---------- welcome ----------

/** After onboarding: the welcome email (with the free ads when the trial was given). */
export function sendWelcomeEmail(input: {
  userId: string;
  fullName: string;
  workspaceId: string;
  workspaceName: string;
  trialGranted: boolean;
}) {
  return safely("welcome", () =>
    queueEmail({
      template: "welcome",
      key: `welcome:${input.userId}`,
      userId: input.userId,
      workspaceId: input.workspaceId,
      props: {
        firstName: firstName(input.fullName),
        workspaceName: input.workspaceName.slice(0, 120),
        trialGranted: input.trialGranted,
      },
    }),
  );
}

// ---------- ad ready / ad failed ----------

const IN_PROGRESS = new Set(["queued", "generating", "rendering"]);

/**
 * Once every version of an ad has ended: "ready" (all finished) or "needs a retry" (some
 * failed, with the credits refunded for them). Called whenever a version ends (render callback,
 * advanceAd). The key changes only when the set of finished / failed versions or the number of
 * jobs (a retry) changes, so a caption re-render or a repeated webhook sends nothing new.
 */
export function notifyAdFinished(projectId: string) {
  return safely("ad finished", async () => {
    const { data: project } = await db()
      .from("ad_projects")
      .select(
        "id, name, workspace_id, created_by, settings, products(name), ad_variants(id, kind, status, formats, thumbnail_key, created_at)",
      )
      .eq("id", projectId)
      .maybeSingle();
    const variants = project?.ad_variants ?? [];
    if (!project || variants.length === 0) return;
    if (variants.some((variant) => IN_PROGRESS.has(variant.status))) return;
    const ready = variants.filter((variant) => variant.status === "ready");
    const failed = variants.filter((variant) => variant.status === "failed");
    if (ready.length + failed.length === 0) return;

    const { data: jobs } = await db()
      .from("jobs")
      .select("id, step, status, created_at, error, models(slug)")
      .eq("ad_project_id", projectId)
      .order("created_at", { ascending: true });
    const allJobs = jobs ?? [];
    const ids = (list: { id: string }[]) =>
      list
        .map((item) => item.id)
        .sort()
        .join(",");
    const key = `ad:${projectId}:${short(`${ids(ready)}|${ids(failed)}|${allJobs.length}`)}`;
    const recipients = project.created_by
      ? [project.created_by]
      : await ownersOf(project.workspace_id);
    // analytics: the person who made the ad (once per outcome, like the email)
    const maker = recipients[0];

    if (failed.length > 0) {
      // refunds of the latest try of each step that failed (what is failed right now)
      const latest = new Map<string, (typeof allJobs)[number]>();
      for (const job of allJobs) if (job.step) latest.set(job.step, job);
      const failedLatest = [...latest.values()].filter((job) => job.status === "failed");
      const failedJobs = failedLatest.map((job) => job.id);
      let refunded = 0;
      if (failedJobs.length > 0) {
        const { data: refunds } = await db()
          .from("credit_ledger")
          .select("amount")
          .eq("type", "refund")
          .in("job_id", failedJobs);
        refunded = (refunds ?? []).reduce((sum, row) => sum + row.amount, 0);
      }
      if (maker) {
        // a failed AI step names its model; otherwise the video assembly (render) failed
        const job = failedLatest[0];
        const reason = job ? job.error : await renderFailure(projectId);
        await track({
          event: "ad_failed",
          userId: maker,
          once: `ad_failed:${key}`,
          properties: {
            model: job?.models?.slug ?? "render",
            reason: reason ? scrubText(reason).slice(0, 160) : "unknown",
            failed_versions: failed.length,
            ready_versions: ready.length,
          },
        });
      }
      for (const userId of recipients) {
        await queueEmail({
          template: "ad-failed",
          key: `${key}:${userId}`,
          userId,
          workspaceId: project.workspace_id,
          props: {
            adId: project.id,
            adName: project.name,
            failedCount: failed.length,
            readyCount: ready.length,
            creditsRefunded: Math.max(0, refunded),
          },
        });
      }
      return;
    }

    const main = [...ready].sort((a, b) => a.created_at.localeCompare(b.created_at))[0]!;
    const formats = [...new Set(ready.flatMap((variant) => variant.formats))];
    if (maker) {
      // what the person waited: from Generate (its first job) to now, or, for hooks /
      // translations added later, from when those versions were ordered
      const newest = variants.reduce((a, b) => (a.created_at > b.created_at ? a : b));
      const more = Date.parse(newest.created_at) - Date.parse(main.created_at) > 60_000;
      const started = more
        ? Date.parse(newest.created_at)
        : Date.parse(allJobs[0]?.created_at ?? main.created_at);
      await track({
        event: "ad_ready",
        userId: maker,
        once: `ad_ready:${key}`,
        properties: {
          render_seconds: Math.max(0, Math.round((Date.now() - started) / 1000)),
          order: more ? "more" : "first",
          versions: ready.length,
          formats: formats.length,
          tier: readAdDraft(project.settings).tier,
        },
      });
    }
    let thumbnailUrl: string | null = null;
    try {
      thumbnailUrl = main.thumbnail_key ? getPublicUrl(main.thumbnail_key) : null;
    } catch {
      thumbnailUrl = null; // R2 not set up
    }
    for (const userId of recipients) {
      await queueEmail({
        template: "ad-ready",
        key: `${key}:${userId}`,
        userId,
        workspaceId: project.workspace_id,
        props: {
          adId: project.id,
          adName: project.name,
          productName: project.products?.name ?? null,
          readyCount: ready.length,
          formats,
          thumbnailUrl,
        },
      });
    }
  });
}

/** The error of the ad's latest failed video assembly, if any. */
async function renderFailure(projectId: string): Promise<string | null> {
  const { data } = await db()
    .from("render_tasks")
    .select("error")
    .eq("ad_project_id", projectId)
    .eq("kind", "render")
    .eq("status", "failed")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.error ?? null;
}

// ---------- low credits ----------

/**
 * After credits were held for a job: if that took the balance below the threshold, tell the
 * owners (at most once per `emailRules.lowCreditEveryDays` per workspace).
 */
export function notifyLowCredits(input: { workspaceId: string; balance: number; spent: number }) {
  if (input.balance >= lowCreditThreshold || input.balance + input.spent < lowCreditThreshold) {
    return Promise.resolve(); // didn't cross the line just now
  }
  return safely("low credits", async () => {
    const name = await workspaceName(input.workspaceId);
    if (!name) return;
    const period = periodNumber(new Date(), emailRules.lowCreditEveryDays);
    for (const userId of await ownersOf(input.workspaceId)) {
      await queueEmail({
        template: "low-credits",
        key: `low-credits:${input.workspaceId}:${period}:${userId}`,
        userId,
        workspaceId: input.workspaceId,
        props: { workspaceName: name, balance: input.balance },
      });
    }
  });
}

// ---------- plan activated ----------

/** A plan payment was recorded (any payment provider): tell the owners. */
export function notifyPlanActivated(input: {
  workspaceId: string;
  paymentId: string;
  planId: PlanId;
  periodEnd: Date;
  amountMinor: number;
  currency: Currency;
  reference: string;
}) {
  return safely("plan activated", async () => {
    const name = await workspaceName(input.workspaceId);
    if (!name) return;
    const plan = getPlan(input.planId);
    for (const userId of await ownersOf(input.workspaceId)) {
      await queueEmail({
        template: "plan-activated",
        key: `plan-activated:${input.paymentId}:${userId}`,
        userId,
        workspaceId: input.workspaceId,
        props: {
          workspaceName: name,
          planName: plan.name,
          credits: plan.credits,
          periodEnd: input.periodEnd.toISOString(),
          amountMinor: input.amountMinor,
          currency: input.currency,
          reference: input.reference.trim().slice(0, 120),
        },
      });
    }
  });
}

// ---------- monthly summary ----------

/**
 * On the first days of a month (India time): queue last month's summary for every workspace
 * that made something, to each owner. Sent by the cron in batches ("later"). Safe to run every
 * day: each summary has its own key.
 */
export async function queueMonthlySummaries(now: Date) {
  const counts = { workspaces: 0, queued: 0 };
  if (!(emailRules.monthlySummaryDays as readonly number[]).includes(indiaDayOfMonth(now))) {
    return counts;
  }
  await safely("monthly summary", async () => {
    const month = previousIndiaMonth(now);
    const { data: usage, error } = await db().rpc("email_monthly_usage", {
      p_from: month.from.toISOString(),
      p_to: month.to.toISOString(),
    });
    if (error) throw new Error(error.message);
    for (const row of usage ?? []) {
      counts.workspaces += 1;
      const [{ data: workspace }, { data: subscription }, { data: lots }] = await Promise.all([
        db().from("workspaces").select("name").eq("id", row.workspace_id).maybeSingle(),
        db()
          .from("subscriptions")
          .select("plan_id")
          .eq("workspace_id", row.workspace_id)
          .in("status", ["trialing", "active", "past_due"])
          .maybeSingle(),
        db()
          .from("credit_ledger")
          .select("amount, expires_at")
          .eq("workspace_id", row.workspace_id)
          .gt("amount", 0)
          .in("type", ["trial", "topup", "grant", "bonus"])
          .or(`expires_at.is.null,expires_at.gt.${now.toISOString()}`),
      ]);
      if (!workspace) continue;
      const balance = Number(row.balance);
      const [next] = creditSchedule(
        balance,
        (lots ?? []).map((lot) => ({ amount: lot.amount, expiresAt: lot.expires_at })),
      );
      const planId = subscription?.plan_id;
      for (const userId of await ownersOf(row.workspace_id)) {
        const result = await queueEmail({
          template: "monthly-summary",
          key: `monthly-summary:${row.workspace_id}:${month.key}:${userId}`,
          userId,
          workspaceId: row.workspace_id,
          deliver: "later",
          props: {
            workspaceName: workspace.name,
            month: month.label,
            adsReady: row.ads_ready,
            imagesReady: row.images_ready,
            creditsUsed: Number(row.credits_used),
            balance,
            planName: planId && isPlanId(planId) ? getPlan(planId).name : null,
            nextExpiry: next
              ? { credits: next.credits, date: new Date(next.expiresAt).toISOString() }
              : null,
          },
        });
        if (result === "queued") counts.queued += 1;
      }
    }
  });
  return counts;
}
