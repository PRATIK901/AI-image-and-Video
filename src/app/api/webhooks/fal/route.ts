import { after } from "next/server";
import { parseFalWebhook } from "@/lib/providers/fal";
import { ProviderError } from "@/lib/providers";
import { handleFalWebhook, verifyJobWebhookToken } from "@/server/jobs";
import { advanceAfterJob } from "@/server/orchestrator";

// POST /api/webhooks/fal?job={id}&token={signed} — fal calls this when a job ends.
// Two checks: our own token (the job id was signed by us) and fal's ED25519 signature.
// Answers 2xx once handled (also for repeats); 5xx makes fal retry for up to ~1 hour.
// After answering, the job's ad (if any) moves forward: e.g. a finished voice-over sends its
// presenter clip. Best-effort: the cron (/api/cron/sync-jobs) catches anything missed.

const json = (body: object, status = 200) => Response.json(body, { status });

export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const jobId = params.get("job") ?? "";
  const token = params.get("token") ?? "";
  if (!jobId || !token || !verifyJobWebhookToken(jobId, token)) {
    return json({ error: "Invalid job token." }, 401);
  }

  let event;
  try {
    event = await parseFalWebhook(request);
  } catch (cause) {
    if (cause instanceof ProviderError && cause.status === 401) {
      return json({ error: "Invalid fal signature." }, 401);
    }
    if (cause instanceof SyntaxError) return json({ error: "Invalid JSON." }, 400);
    console.error("fal webhook: couldn't check the signature", cause);
    return json({ error: "Try again later." }, 503); // e.g. fal's key list was unreachable
  }

  try {
    const result = await handleFalWebhook(jobId, event);
    if (result.result === "finished") {
      after(() =>
        advanceAfterJob(jobId).catch((cause) =>
          console.error(`Job ${jobId}: couldn't move its ad forward`, cause),
        ),
      );
    }
    return json(result);
  } catch (cause) {
    console.error(`fal webhook for job ${jobId} failed`, cause);
    return json({ error: "Couldn't process the result. Please retry." }, 500);
  }
}
