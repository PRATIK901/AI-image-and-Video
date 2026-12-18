import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// fal.ts is server-only and calls fal: replace the fal client with a stand-in.
vi.mock("server-only", () => ({}));

const queue = vi.hoisted(() => ({
  submit: vi.fn(),
  status: vi.fn(),
  result: vi.fn(),
}));
const subscribe = vi.hoisted(() => vi.fn());
vi.mock("@fal-ai/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@fal-ai/client")>()),
  createFalClient: () => ({ queue, subscribe }),
}));

const { falProvider, findFiles, parseFalWebhook, runFal, verifyFalWebhook } =
  await import("./fal.ts");

// A test signing key in place of fal's: its public half is served as the fake JWKS.
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const jwks = { keys: [{ kty: "OKP", crv: "Ed25519", x: publicKey.export({ format: "jwk" }).x }] };
const NOW = 1_800_000_000_000;

function signedRequest(body: string, overrides: Record<string, string> = {}) {
  const fields = { requestId: "req-1", userId: "user-1", timestamp: String(NOW / 1000) };
  const hash = createHash("sha256").update(body).digest("hex");
  const message = [fields.requestId, fields.userId, fields.timestamp, hash].join("\n");
  const signature = sign(null, Buffer.from(message), privateKey).toString("hex");
  return new Request("https://example.com/api/webhooks/fal", {
    method: "POST",
    body,
    headers: {
      "x-fal-webhook-request-id": fields.requestId,
      "x-fal-webhook-user-id": fields.userId,
      "x-fal-webhook-timestamp": fields.timestamp,
      "x-fal-webhook-signature": signature,
      ...overrides,
    },
  });
}

beforeEach(() => {
  vi.stubEnv("FAL_KEY", "test-key");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(jwks)),
  );
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("falProvider", () => {
  it("submits to the queue with the webhook URL and returns the request id", async () => {
    queue.submit.mockResolvedValue({ request_id: "abc", status: "IN_QUEUE" });
    const job = await falProvider.submit("fal-ai/flux/schnell", { prompt: "x" }, "https://h/wh");
    expect(job).toEqual({ requestId: "abc" });
    expect(queue.submit).toHaveBeenCalledWith("fal-ai/flux/schnell", {
      input: { prompt: "x" },
      webhookUrl: "https://h/wh",
    });
  });

  it("turns fal's queue states into ours", async () => {
    const status = (value: object) => {
      queue.status.mockResolvedValueOnce(value);
      return falProvider.getStatus("fal-ai/flux/schnell", "abc");
    };
    expect(await status({ status: "IN_QUEUE", queue_position: 3 })).toEqual({
      state: "queued",
      queuePosition: 3,
      error: null,
    });
    expect((await status({ status: "IN_PROGRESS", logs: [] })).state).toBe("running");
    expect((await status({ status: "COMPLETED", logs: [] })).state).toBe("succeeded");
    expect(await status({ status: "COMPLETED", logs: [], error: "Out of memory" })).toEqual({
      state: "failed",
      queuePosition: null,
      error: "Out of memory",
    });
  });

  it("returns the result with every file link", async () => {
    queue.result.mockResolvedValue({
      requestId: "abc",
      data: { images: [{ url: "https://fal.media/a.jpg", content_type: "image/jpeg" }], seed: 1 },
    });
    const result = await falProvider.getResult("fal-ai/flux/schnell", "abc");
    expect(result.files).toEqual([
      { kind: "url", url: "https://fal.media/a.jpg", contentType: "image/jpeg" },
    ]);
    expect(result.costUsd).toBeNull();
  });

  it("wraps fal errors in a ProviderError", async () => {
    queue.status.mockRejectedValue(new Error("socket hang up"));
    await expect(falProvider.getStatus("fal-ai/flux/schnell", "abc")).rejects.toMatchObject({
      name: "ProviderError",
      provider: "fal",
      retryable: true,
    });
  });
});

describe("findFiles", () => {
  it("finds video, audio and image links anywhere in a result", () => {
    const files = findFiles({
      video: { url: "https://fal.media/v.mp4", content_type: "video/mp4" },
      audio: { url: "https://fal.media/a.mp3" },
      images: [{ url: "https://fal.media/1.png" }, { url: "not-a-link" }],
    });
    expect(files.map((file) => (file.kind === "url" ? file.url : ""))).toEqual([
      "https://fal.media/v.mp4",
      "https://fal.media/a.mp3",
      "https://fal.media/1.png",
    ]);
  });
});

describe("fal webhooks", () => {
  const body = JSON.stringify({
    request_id: "req-1",
    status: "OK",
    payload: { images: [{ url: "https://fal.media/a.jpg" }] },
  });

  it("accepts a correctly signed call and reads it", async () => {
    const event = await parseFalWebhook(signedRequest(body));
    expect(event).toMatchObject({ requestId: "req-1", ok: true, error: null });
    expect(event.files).toHaveLength(1);
  });

  it("rejects a changed body", async () => {
    const request = signedRequest(body);
    const tampered = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: body.replace("a.jpg", "b.jpg"),
    });
    await expect(parseFalWebhook(tampered)).rejects.toMatchObject({ status: 401 });
  });

  it("rejects old calls and missing headers", async () => {
    const old = signedRequest(body, { "x-fal-webhook-timestamp": String(NOW / 1000 - 600) });
    const bytes = new TextEncoder().encode(body);
    expect(await verifyFalWebhook(old.headers, bytes)).toBe(false);
    const headers = new Headers(signedRequest(body).headers);
    headers.delete("x-fal-webhook-signature");
    expect(await verifyFalWebhook(headers, bytes)).toBe(false);
  });

  it("reports a failed job", async () => {
    const failed = JSON.stringify({
      request_id: "req-1",
      status: "ERROR",
      error: "Invalid status code: 422",
      payload: { detail: [] },
    });
    expect(await parseFalWebhook(signedRequest(failed))).toMatchObject({
      ok: false,
      files: [],
      error: "Invalid status code: 422",
    });
  });
});

describe("runFal", () => {
  it("waits for a short job and returns its output and files", async () => {
    subscribe.mockResolvedValueOnce({
      data: {
        audio: { url: "https://v3b.fal.media/files/a.mp3", content_type: "audio/mpeg" },
        duration_ms: 1200,
      },
      requestId: "req-9",
    });
    const result = await runFal("fal-ai/minimax/speech-2.8-turbo", { prompt: "Hi" });
    expect(subscribe).toHaveBeenCalledWith("fal-ai/minimax/speech-2.8-turbo", {
      input: { prompt: "Hi" },
    });
    expect(result.files).toEqual([
      { kind: "url", url: "https://v3b.fal.media/files/a.mp3", contentType: "audio/mpeg" },
    ]);
    expect(result.output).toMatchObject({ duration_ms: 1200 });
  });

  it("turns fal errors into ProviderErrors", async () => {
    subscribe.mockRejectedValueOnce(new Error("socket hang up"));
    await expect(runFal("x", {})).rejects.toMatchObject({ name: "ProviderError", retryable: true });
  });
});
