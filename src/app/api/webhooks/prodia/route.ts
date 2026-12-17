import { syncJob, verifyJobWebhookToken } from "@/server/jobs";

// POST /api/webhooks/prodia?job={id}&token={signed}
// Prodia can't send webhooks (checked in its docs, 2026-12-17), so this route doesn't trust a
// request body: when called with a valid token it asks Prodia itself how the job is doing and
// finishes it if it ended. The 5-minute cron (/api/cron/sync-jobs) does the same for every
// unfinished Prodia job. Safe to call many times.

const json = (body: object, status = 200) => Response.json(body, { status });

export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const jobId = params.get("job") ?? "";
  const token = params.get("token") ?? "";
  if (!jobId || !token || !verifyJobWebhookToken(jobId, token)) {
    return json({ error: "Invalid job token." }, 401);
  }
  try {
    return json(await syncJob(jobId));
  } catch (cause) {
    console.error(`Prodia check for job ${jobId} failed`, cause);
    return json({ error: "Couldn't check the job. Please retry." }, 500);
  }
}
