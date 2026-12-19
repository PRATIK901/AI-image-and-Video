"use server";

import { z } from "zod";
import { plans, topUpPacks } from "@config/pricing";
import { getPaymentProvider } from "@/server/billing";
import type { CheckoutResult } from "@/server/billing/types";
import { getAppContext } from "@/server/dashboard";

// The buy buttons on /app/billing. The provider decides what happens: today ("manual") a
// "contact us" box, later a payment page.

const itemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plan"), planId: z.enum(plans.map((plan) => plan.id)) }),
  z.object({ kind: z.literal("topup"), packId: z.enum(topUpPacks.map((pack) => pack.id)) }),
]);

export async function startCheckout(
  input: z.input<typeof itemSchema>,
): Promise<CheckoutResult | { error: string }> {
  const item = itemSchema.safeParse(input);
  if (!item.success) return { error: "This plan or pack doesn't exist." };
  const { user, workspace } = await getAppContext();
  try {
    return await getPaymentProvider().createCheckout(
      item.data,
      { id: workspace.id, name: workspace.name, email: user.email ?? "" },
      workspace.currency === "USD" ? "USD" : "INR",
    );
  } catch (error) {
    console.error("Checkout failed:", error);
    return { error: "Couldn't start the payment. Please try again." };
  }
}
