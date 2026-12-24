import { emailRules } from "@config/emails";
import { isCronRequest } from "@/server/cron-auth";
import { drainEmails } from "@/server/email-queue";
import { syncStuckJobs } from "@/server/jobs";
import { advanceActiveAds } from "@/server/orchestrator";

// GET /api/cron/sync-jobs — the safety net for jobs whose webhook never came.
// Called every 5 minutes by the render worker (worker/src/sync-jobs.ts), because Vercel's free
// plan runs crons once a day only: vercel.json calls it daily as a backup (on Pro it may be
// "*/5 * * * *"). Every caller sends "Authorization: Bearer <CRON_SECRET>".
// Then it moves forward every ad still being made (in case a webhook's follow-up was lost), and
// sends a few emails that are still waiting (drainEmails never throws).

export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const jobs = await syncStuckJobs();
    const ads = await advanceActiveAds();
    const emails = await drainEmails(emailRules.batchPerJobCron);
    return Response.json({ ...jobs, ads, emails }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Job sync failed", cause);
    return Response.json({ error: "Job sync failed." }, { status: 500 });
  }
}
