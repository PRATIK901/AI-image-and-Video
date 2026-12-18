import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import {
  adConfigSchema,
  calculateCredits,
  pricesFromCatalog,
  type AdConfig,
  type CreditEstimate,
  type CreditPrices,
} from "@/lib/credit-estimate";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getEnabledModels, getTierPresets } from "@/server/models";

// Typed wrappers around the credit functions in Postgres
// (supabase/migrations/20261217150000_credit_functions.sql). They use the admin (service
// role) client, the only role allowed to call them. Call them from trusted server code only
// (Generate API, webhooks, billing), never with amounts or ids taken blindly from the browser.

/** Error codes the database functions raise (the error message is the code). */
export const creditErrorCodes = [
  "INVALID_AMOUNT",
  "INVALID_TYPE",
  "NOTE_REQUIRED",
  "WORKSPACE_NOT_FOUND",
  "JOB_NOT_FOUND",
  "PAYMENT_NOT_FOUND",
  "ALREADY_RESERVED",
  "TRIAL_STANDARD_ONLY",
  "INSUFFICIENT_CREDITS",
  "NO_RESERVATION",
  "ALREADY_COMMITTED",
  "ALREADY_REFUNDED",
] as const;

export type CreditErrorCode = (typeof creditErrorCodes)[number] | "UNKNOWN";

/** A credit function said no. `code` is for code, `message` is a sentence for people. */
export class CreditError extends Error {
  readonly code: CreditErrorCode;

  constructor(code: CreditErrorCode, message: string) {
    super(message);
    this.name = "CreditError";
    this.code = code;
  }
}

function toCreditError(error: PostgrestError): CreditError {
  const code = creditErrorCodes.find((known) => known === error.message);
  return code
    ? new CreditError(code, error.details || code)
    : new CreditError("UNKNOWN", error.message);
}

/** Unwraps a Supabase result: returns the data or throws a CreditError. */
function unwrap<T>({ data, error }: { data: T; error: PostgrestError | null }): NonNullable<T> {
  if (error) throw toCreditError(error);
  if (data === null || data === undefined)
    throw new CreditError("UNKNOWN", "The credit function returned nothing.");
  return data;
}

const db = () => createSupabaseAdminClient();

/** Credits available now (credits held by running jobs are already taken off). */
export async function getBalance(workspaceId: string): Promise<number> {
  return unwrap(await db().rpc("get_balance", { p_workspace_id: workspaceId }));
}

/**
 * True while the workspace has only ever had free-trial credits: it may then only make
 * Standard ads, and they are watermarked.
 */
export async function hasTrialOnly(workspaceId: string): Promise<boolean> {
  return unwrap(await db().rpc("has_trial_only", { p_workspace_id: workspaceId }));
}

/**
 * Holds credits when a job starts. Throws CreditError INSUFFICIENT_CREDITS if the balance is
 * too low, TRIAL_STANDARD_ONLY for HD / Premium on trial credits. `watermark` = the ad must
 * be watermarked (trial). Calling it again for the same job and amount is safe.
 */
export async function reserveCredits(input: {
  workspaceId: string;
  amount: number;
  jobId: string;
}) {
  const row = unwrap(
    await db()
      .rpc("reserve_credits", {
        p_workspace_id: input.workspaceId,
        p_amount: input.amount,
        p_job_id: input.jobId,
      })
      .single(),
  );
  return { ledgerId: row.ledger_id, balance: row.balance, watermark: row.watermark };
}

/** The job succeeded: the held credits are now spent. Safe to call twice. */
export async function commitCredits(jobId: string) {
  const row = unwrap(await db().rpc("commit_credits", { p_job_id: jobId }).single());
  return { ledgerId: row.ledger_id, balance: row.balance, alreadyCommitted: row.already_committed };
}

/** The job failed: the held credits go back. Never refunds twice (`alreadyRefunded`). */
export async function refundCredits(jobId: string, reason: string) {
  const row = unwrap(
    await db().rpc("refund_credits", { p_job_id: jobId, p_reason: reason }).single(),
  );
  return {
    ledgerId: row.ledger_id,
    refunded: row.refunded,
    balance: row.balance,
    alreadyRefunded: row.already_refunded,
  };
}

/**
 * Adds credits: "topup" for payments / plan renewals (pass paymentId so a payment can only top
 * up once), "grant" for admin corrections (may be negative; a note is required).
 */
export async function grantCredits(input: {
  workspaceId: string;
  amount: number;
  type: "topup" | "grant";
  note: string;
  paymentId?: string;
}) {
  const row = unwrap(
    await db()
      .rpc("grant_credits", {
        p_workspace_id: input.workspaceId,
        p_amount: input.amount,
        p_type: input.type,
        p_note: input.note,
        p_payment_id: input.paymentId,
      })
      .single(),
  );
  return { ledgerId: row.ledger_id, balance: row.balance, alreadyGranted: row.already_granted };
}

/**
 * Credits an ad order will cost (tier, variations, extra hooks, languages). Prices come from
 * the database: each tier's preset presenter model and the lip-sync model. Throws a ZodError
 * for an invalid order.
 */
export async function estimateCredits(adConfig: AdConfig): Promise<CreditEstimate> {
  const config = adConfigSchema.parse(adConfig);
  return calculateCredits(await getCreditPrices(), config);
}

/** Credit prices per tier, hook and language, from the models table (e.g. for tier cards). */
export async function getCreditPrices(): Promise<CreditPrices> {
  const [presets, lipsync] = await Promise.all([getTierPresets(), getEnabledModels("lipsync")]);
  return pricesFromCatalog(presets, lipsync);
}
