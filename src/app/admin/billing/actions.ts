"use server";

import { z } from "zod";
import { plans, topUpPacks } from "@config/pricing";
import { getPaymentProvider } from "@/server/billing";
import { activatePlan, addTopUp, grantBonus } from "@/server/billing/manual";
import { BillingError } from "@/server/billing/records";
import { CreditError } from "@/server/credits";
import { requireAdmin } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";

// /admin/billing: record UPI payments by hand (the "manual" provider). Admin only: every
// action checks requireAdmin() first (anyone can call a server action directly).

export type AdminResult = { ok: string } | { error: string };

const paid = {
  workspaceId: z.uuid(),
  currency: z.enum(["INR", "USD"]),
  amountPaid: z.coerce.number().min(0).max(10_000_000),
  reference: z
    .string()
    .trim()
    .min(4, "Type the UPI / bank reference (UTR) of the payment.")
    .max(120),
};

const planSchema = z.object({ ...paid, planId: z.enum(plans.map((plan) => plan.id)) });
const topUpSchema = z.object({ ...paid, packId: z.enum(topUpPacks.map((pack) => pack.id)) });
const bonusSchema = z.object({
  workspaceId: z.uuid(),
  credits: z.coerce
    .number()
    .int()
    .min(-100_000)
    .max(100_000)
    .refine((n) => n !== 0, "Not 0."),
  note: z.string().trim().min(3, "Say why (the customer sees this note).").max(200),
});

function problem(error: unknown): { error: string } {
  if (error instanceof BillingError || error instanceof CreditError)
    return { error: error.message };
  if (error instanceof Error && error.message.startsWith("Done, but"))
    return { error: error.message };
  console.error("Admin billing action failed:", error);
  return { error: "That didn't work. Please try again." };
}

const firstIssue = (error: z.ZodError) => ({
  error: error.issues[0]?.message ?? "Check the form.",
});

export async function adminActivatePlan(input: z.input<typeof planSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    const result = await activatePlan({ ...parsed.data, actorId: admin.id });
    return {
      ok: result.alreadyRecorded
        ? "This payment was already recorded: nothing changed."
        : `Plan active. New balance: ${result.balance.toLocaleString("en-IN")} credits.`,
    };
  } catch (error) {
    return problem(error);
  }
}

export async function adminAddTopUp(input: z.input<typeof topUpSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = topUpSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    const result = await addTopUp({ ...parsed.data, actorId: admin.id });
    return {
      ok: result.alreadyRecorded
        ? "This payment was already recorded: nothing changed."
        : `Credits added. New balance: ${result.balance.toLocaleString("en-IN")} credits.`,
    };
  } catch (error) {
    return problem(error);
  }
}

export async function adminGrantBonus(input: z.input<typeof bonusSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = bonusSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    const result = await grantBonus(parsed.data);
    // grant_credits logs "credits.granted" without knowing who: this row names the admin
    await logAdminAction({
      actorId: admin.id,
      action: "admin.credits_changed",
      workspaceId: parsed.data.workspaceId,
      target: { table: "credit_ledger", id: result.ledgerId },
      details: { credits: parsed.data.credits, note: parsed.data.note },
    });
    return { ok: `Done. New balance: ${result.balance.toLocaleString("en-IN")} credits.` };
  } catch (error) {
    return problem(error);
  }
}

export async function adminCancelPlan(
  workspaceId: string,
  immediately: boolean,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!z.uuid().safeParse(workspaceId).success) return { error: "Pick a workspace." };
  try {
    await getPaymentProvider().cancelSubscription(workspaceId, {
      immediately,
      actorId: admin.id,
    });
    return { ok: immediately ? "Plan ended now." : "Plan will end with its current month." };
  } catch (error) {
    return problem(error);
  }
}
