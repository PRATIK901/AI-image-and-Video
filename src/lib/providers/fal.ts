import "server-only";

import { createHash, createPublicKey, verify, type KeyObject } from "node:crypto";
import { ApiError, createFalClient, type FalClient } from "@fal-ai/client";
import { serverEnv } from "../env.ts";
import { fakeServicesUrl, throughFakeServices } from "../fake-services.ts";
import { providerFetch } from "./http.ts";
import { ProviderError, type AIProvider, type JobStatus, type ResultFile } from "./types.ts";

// fal.ai: presenters, lip-sync, voice, B-roll, images. Uses the official @fal-ai/client
// queue API (checked 2026-12-17, client 1.11):
//   queue.submit(endpointId, { input, webhookUrl }) → { request_id, … }
//   queue.status(endpointId, { requestId })        → IN_QUEUE | IN_PROGRESS | COMPLETED
//   queue.result(endpointId, { requestId })        → { data, requestId }
// Endpoint ids come from the models table. Docs: fal.ai/docs/model-apis/model-endpoints/queue

let client: FalClient | null = null;
/** Made on first use, so a missing FAL_KEY only matters when fal is really called. */
const fal = () =>
  (client ??= createFalClient({
    credentials: serverEnv.FAL_KEY,
    // end-to-end tests: the fake fal (src/lib/fake-services.ts)
    ...(fakeServicesUrl() && {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(throughFakeServices(String(input)), init),
    }),
  }));

/** Runs a fal call and turns its errors into ProviderErrors. */
async function call<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    if (error instanceof ApiError) {
      const detail = error.body ? ` ${JSON.stringify(error.body).slice(0, 300)}` : "";
      throw new ProviderError("fal", `${error.message}${detail}`, error.status);
    }
    throw new ProviderError("fal", error instanceof Error ? error.message : String(error));
  }
}

/** Finds every file link in a fal result ({ images: [{ url }] }, { video: { url } }, …). */
export function findFiles(value: unknown, found: ResultFile[] = []): ResultFile[] {
  if (Array.isArray(value)) {
    for (const item of value) findFiles(item, found);
  } else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.url === "string" && /^https?:\/\//.test(record.url)) {
      const type = record.content_type;
      found.push({
        kind: "url",
        url: record.url,
        contentType: typeof type === "string" ? type : null,
      });
    } else {
      for (const item of Object.values(record)) findFiles(item, found);
    }
  }
  return found;
}

export const falProvider: AIProvider = {
  name: "fal",
  webhooks: true,

  async submit(modelEndpoint, input, webhookUrl) {
    const queued = await call(() => fal().queue.submit(modelEndpoint, { input, webhookUrl }));
    return { requestId: queued.request_id };
  },

  async getStatus(modelEndpoint, requestId): Promise<JobStatus> {
    const status = await call(() => fal().queue.status(modelEndpoint, { requestId }));
    if (status.status === "IN_QUEUE") {
      return { state: "queued", queuePosition: status.queue_position, error: null };
    }
    if (status.status === "IN_PROGRESS")
      return { state: "running", queuePosition: null, error: null };
    // A finished job that failed is still "COMPLETED", with an `error` text (fal queue docs).
    const error = (status as { error?: unknown }).error;
    return typeof error === "string" && error
      ? { state: "failed", queuePosition: null, error }
      : { state: "succeeded", queuePosition: null, error: null };
  },

  async getResult(modelEndpoint, requestId) {
    const { data } = await call(() => fal().queue.result(modelEndpoint, { requestId }));
    // fal doesn't report the price of a job: work it out from the models table.
    return { output: data, files: findFiles(data), costUsd: null };
  },
};

/**
 * Runs a SHORT fal job and waits for it (fal's subscribe: queue + polling). Only for calls that
 * take seconds, like a voice-over; videos go through submit() + a webhook.
 */
export async function runFal(modelEndpoint: string, input: Record<string, unknown>) {
  const { data } = await call(() => fal().subscribe(modelEndpoint, { input }));
  return { output: data, files: findFiles(data), costUsd: null };
}

// ---------------------------------------------------------------------------
// Webhooks: fal POSTs the result to our webhook URL (public https only; it drops localhost).
// Payload: { request_id, gateway_request_id, status: "OK" | "ERROR", payload, error?,
// payload_error? }. Signed with ED25519; checked as in fal.ai/docs/model-apis/model-endpoints/webhooks.
// fal retries until we answer 2xx (up to ~1 hour), so the receiver must be idempotent.
// ---------------------------------------------------------------------------

const JWKS_URL = "https://rest.fal.ai/.well-known/jwks.json";
const KEY_CACHE_MS = 60 * 60 * 1000; // fal allows up to 24 h
const MAX_CLOCK_SKEW_SECONDS = 300;

let keyCache: { keys: KeyObject[]; fetchedAt: number } | null = null;

/** fal's public signing keys (JWKS), cached for an hour. */
async function falPublicKeys(now: number): Promise<KeyObject[]> {
  if (keyCache && now - keyCache.fetchedAt < KEY_CACHE_MS) return keyCache.keys;
  const response = await providerFetch("fal", JWKS_URL, {});
  const { keys = [] } = (await response.json()) as { keys?: { x?: unknown }[] };
  const parsed = keys.flatMap((key) =>
    typeof key.x === "string"
      ? [createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: key.x }, format: "jwk" })]
      : [],
  );
  keyCache = { keys: parsed, fetchedAt: now };
  return parsed;
}

/**
 * true if a webhook call really comes from fal: checks the 4 X-Fal-Webhook-* headers, that it
 * is less than 5 minutes old, and its ED25519 signature over the exact body bytes.
 */
export async function verifyFalWebhook(
  headers: Headers,
  body: Uint8Array,
  now = Date.now(),
): Promise<boolean> {
  const requestId = headers.get("x-fal-webhook-request-id");
  const userId = headers.get("x-fal-webhook-user-id");
  const timestamp = headers.get("x-fal-webhook-timestamp");
  const signature = headers.get("x-fal-webhook-signature");
  if (!requestId || !userId || !timestamp || !signature) return false;
  if (!/^\d+$/.test(timestamp)) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_CLOCK_SKEW_SECONDS) return false;
  if (!/^(?:[0-9a-f]{2})+$/i.test(signature)) return false;

  const bodyHash = createHash("sha256").update(body).digest("hex");
  const message = Buffer.from([requestId, userId, timestamp, bodyHash].join("\n"), "utf8");
  const signatureBytes = Buffer.from(signature, "hex");
  const keys = await falPublicKeys(now);
  return keys.some((key) => {
    try {
      return verify(null, message, key, signatureBytes);
    } catch {
      return false;
    }
  });
}

export type FalWebhookEvent = {
  requestId: string;
  /** false when the job failed (or its result couldn't be sent: then try getResult()). */
  ok: boolean;
  output: unknown;
  files: ResultFile[];
  error: string | null;
};

/** Checks a fal webhook request and reads it. Throws a ProviderError (401) if it's fake. */
export async function parseFalWebhook(request: Request): Promise<FalWebhookEvent> {
  const body = new Uint8Array(await request.arrayBuffer());
  if (!(await verifyFalWebhook(request.headers, body))) {
    throw new ProviderError("fal", "webhook signature is not valid", 401);
  }
  const event = JSON.parse(new TextDecoder().decode(body)) as {
    request_id: string;
    status: "OK" | "ERROR";
    payload: unknown;
    error?: string;
    payload_error?: string;
  };
  const error = event.error ?? event.payload_error ?? null;
  const ok = event.status === "OK" && error === null;
  return {
    requestId: event.request_id,
    ok,
    output: event.payload,
    files: ok ? findFiles(event.payload) : [],
    error,
  };
}
