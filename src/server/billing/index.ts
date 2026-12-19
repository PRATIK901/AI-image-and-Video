import "server-only";

import { paymentProviderId } from "@config/billing";
import { manualProvider } from "./manual";
import type { PaymentProvider } from "./types";

// The payment provider in use (config/billing.ts → paymentProviderId). Adding a real payment
// company later: write src/server/billing/<name>.ts implementing PaymentProvider (its webhook
// records payments with records.ts), add it here, and switch paymentProviderId.

const providers: Record<typeof paymentProviderId, PaymentProvider> = {
  manual: manualProvider,
};

export function getPaymentProvider(): PaymentProvider {
  return providers[paymentProviderId];
}
