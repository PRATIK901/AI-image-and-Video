import { runBillingMaintenance } from "@/server/billing/records";
import { isCronRequest } from "@/server/cron-auth";

// GET /api/cron/billing — once a day (vercel.json), "Authorization: Bearer <CRON_SECRET>".
// Plans whose month ended become "payment due" (then "expired" after the grace days, or
// "canceled" if they were cancelled), and unused credits whose time is up expire.

export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runBillingMaintenance();
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Billing maintenance failed", cause);
    return Response.json({ error: "Billing maintenance failed." }, { status: 500 });
  }
}
