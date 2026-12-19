import { getPaymentProvider } from "@/server/billing";

// POST /api/webhooks/billing — where the payment company tells us about payments. The
// provider checks the request's signature and records payments (src/server/billing). The
// "manual" provider has no webhooks, so today this answers 404.

export async function POST(request: Request) {
  try {
    const { status, body } = await getPaymentProvider().handleWebhook(request);
    return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    // 500 = the provider sends it again later
    console.error("Billing webhook failed", cause);
    return Response.json({ error: "Billing webhook failed." }, { status: 500 });
  }
}
