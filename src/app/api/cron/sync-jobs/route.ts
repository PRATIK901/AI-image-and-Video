import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";
import { syncStuckJobs } from "@/server/jobs";
import { advanceActiveAds } from "@/server/orchestrator";

// GET /api/cron/sync-jobs — the safety net for jobs whose webhook never came.
// Vercel runs it every 5 minutes (vercel.json; needs the Pro plan — Hobby allows daily only)
// and sends "Authorization: Bearer <CRON_SECRET>". Any other scheduler can call it the same way.
// Then it moves forward every ad still being made (in case a webhook's follow-up was lost).

function isAuthorized(request: Request) {
  const expected = Buffer.from(`Bearer ${serverEnv.CRON_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const jobs = await syncStuckJobs();
    const ads = await advanceActiveAds();
    return Response.json({ ...jobs, ads }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Job sync failed", cause);
    return Response.json({ error: "Job sync failed." }, { status: 500 });
  }
}
