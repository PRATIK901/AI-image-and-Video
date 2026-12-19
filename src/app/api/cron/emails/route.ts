import { emailRules } from "@config/emails";
import { isCronRequest } from "@/server/cron-auth";
import { drainEmails } from "@/server/email-queue";
import { queueMonthlySummaries } from "@/server/notifications";

// GET /api/cron/emails — daily (vercel.json, 03:30 UTC = 9 am India), "Authorization: Bearer
// <CRON_SECRET>". On the first days of the month it queues last month's summaries, then it
// sends waiting emails and retries failed ones (at most emailRules.batchPerCron per run).

export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summaries = await queueMonthlySummaries(new Date());
  const emails = await drainEmails(emailRules.batchPerCron);
  return Response.json({ summaries, emails }, { headers: { "Cache-Control": "no-store" } });
}
