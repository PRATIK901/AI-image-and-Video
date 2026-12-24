// Fake outside services for the end-to-end tests (Prompt 45). Started by playwright.config.ts.
//
// The app runs with E2E_FAKE_SERVICES_URL=http://127.0.0.1:4010, so every call it makes to an
// outside service arrives here as /<host>/<path> (src/lib/fake-services.ts):
//
//   queue.fal.run/...        fal queue: submit, status, result. Each job "finishes" at once and
//                            its webhook is sent signed (ED25519) like fal's, TWICE (fal retries),
//                            so the tests also prove the webhook receiver is idempotent.
//   rest.fal.ai/.well-known  the public key that signs those webhooks (JWKS)
//   fal.media/files/...      the jobs' result files (tiny real MP3 / MP4 / JPG / PNG)
//   openrouter.ai/...        the text model: fixed, safe answers chosen by the schema name
//   api.resend.com/emails    emails are kept here, never sent
//   shop.example.com/...     a product page with a photo (for "import a product")
//   r2/<bucket>/<key>        a small S3 (R2) stand-in: put, get, head, delete, list
//
// Control (only for the tests): GET /__control/health, POST /__control/fail { endpoint }
// (the next fal job whose model contains `endpoint` fails), GET /__control/state.
// No network access, no secrets: run with `node e2e/fake-services.ts`.

import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.FAKE_SERVICES_PORT ?? 4010);
const fixture = (name: string) =>
  readFileSync(fileURLToPath(new URL(`fixtures/${name}`, import.meta.url)));

const files = {
  mp4: { body: fixture("clip.mp4"), type: "video/mp4" },
  mp3: { body: fixture("voice.mp3"), type: "audio/mpeg" },
  jpg: { body: fixture("poster.jpg"), type: "image/jpeg" },
  png: { body: fixture("product.png"), type: "image/png" },
};

/** Must match FAKE_PRODUCT in e2e/helpers/services.ts. */
const PRODUCT = {
  name: "Glow Test Serum",
  brand: "E2E Test Shop",
  description: "A light serum that fits into a simple morning routine.",
  price: "799",
};

// ---------- state ----------

type FalJob = { endpoint: string; input: unknown; output: unknown; error: string | null };
const falJobs = new Map<string, FalJob>();
const failNext: string[] = [];
const webhooks: { requestId: string; endpoint: string; status: number }[] = [];
const textCalls: string[] = [];
const emails: unknown[] = [];
const objects = new Map<string, { body: Buffer; type: string; meta: Record<string, string> }>();

// a presenter photo is "already in storage" (e2e/seed.ts points the test presenter at it)
objects.set(`${process.env.R2_BUCKET ?? "e2e-media"}/e2e/presenter.png`, {
  body: files.png.body,
  type: files.png.type,
  meta: {},
});

// ---------- fal ----------

const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const publicJwk = publicKey.export({ format: "jwk" });
const FAL_USER = "e2e-user";

const fileUrl = (name: string) => `https://fal.media/files/${name}`;

/** A result shaped like the real model's (only the fields the app reads). */
function falOutput(endpoint: string, input: Record<string, unknown>) {
  const id = randomUUID();
  if (endpoint.includes("speech-to-text")) {
    const words = ["Meet", "the", "serum", "for", "busy", "mornings."];
    return {
      text: words.join(" "),
      language_code: "eng",
      words: words.map((text, index) => ({
        text,
        start: index * 0.15,
        end: index * 0.15 + 0.12,
        type: "word",
      })),
    };
  }
  if (endpoint.includes("speech")) {
    return {
      audio: { url: fileUrl(`voice-${id}.mp3`), content_type: "audio/mpeg" },
      duration_ms: 1000,
    };
  }
  if (endpoint.includes("nsfw")) {
    const urls = Array.isArray(input.image_urls) ? input.image_urls : [];
    return { has_nsfw_concepts: urls.map(() => false) };
  }
  if (endpoint.includes("extract-frame")) {
    return { images: [{ url: fileUrl(`frame-${id}.jpg`), content_type: "image/jpeg" }] };
  }
  if (/video|avatar|flashtalk|omnihuman|lipsync/.test(endpoint)) {
    return { video: { url: fileUrl(`clip-${id}.mp4`), content_type: "video/mp4" }, duration: 1 };
  }
  return { images: [{ url: fileUrl(`image-${id}.png`), content_type: "image/png" }] };
}

/** Sends a job's webhook the way fal does (signed), retrying until the app answers 2xx. */
async function sendWebhook(url: string, requestId: string, job: FalJob) {
  const body = JSON.stringify({
    request_id: requestId,
    gateway_request_id: requestId,
    status: job.error ? "ERROR" : "OK",
    payload: job.error ? { detail: job.error } : job.output,
    ...(job.error && { error: job.error }),
  });
  for (let attempt = 0; attempt < 30; attempt++) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const hash = createHash("sha256").update(body).digest("hex");
    const message = [requestId, FAL_USER, timestamp, hash].join("\n");
    const signature = sign(null, Buffer.from(message), privateKey).toString("hex");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-fal-webhook-request-id": requestId,
          "x-fal-webhook-user-id": FAL_USER,
          "x-fal-webhook-timestamp": timestamp,
          "x-fal-webhook-signature": signature,
        },
        body,
      });
      webhooks.push({ requestId, endpoint: job.endpoint, status: response.status });
      if (response.ok) return;
    } catch {
      // the app isn't answering yet: try again
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

async function deliverTwice(url: string, requestId: string, job: FalJob) {
  await new Promise((resolve) => setTimeout(resolve, 300)); // after the app saved the request id
  await sendWebhook(url, requestId, job);
  await new Promise((resolve) => setTimeout(resolve, 500));
  await sendWebhook(url, requestId, job); // fal may deliver a webhook again
}

function fal(request: IncomingMessage, url: URL, rest: string, body: Buffer) {
  const found = /\/requests\/([^/]+)(\/status)?$/.exec(rest);
  if (found) {
    const job = falJobs.get(found[1]);
    if (!job) return json(404, { detail: "Request not found" });
    if (found[2]) {
      return json(200, {
        status: "COMPLETED",
        request_id: found[1],
        ...(job.error && { error: job.error }),
      });
    }
    return job.error ? json(422, { detail: job.error }) : json(200, job.output);
  }
  if (request.method !== "POST") return json(405, { detail: "POST only" });

  const endpoint = rest.replace(/^\/+|\/+$/g, "");
  const input =
    body.length > 0 ? (JSON.parse(body.toString("utf8")) as Record<string, unknown>) : {};
  const failIndex = failNext.findIndex((part) => endpoint.includes(part));
  const error = failIndex === -1 ? null : "E2E test: this job was told to fail.";
  if (failIndex !== -1) failNext.splice(failIndex, 1);
  const requestId = randomUUID();
  const job: FalJob = { endpoint, input, output: error ? null : falOutput(endpoint, input), error };
  falJobs.set(requestId, job);

  const webhook = url.searchParams.get("fal_webhook");
  if (webhook) void deliverTwice(webhook, requestId, job);
  const base = `https://queue.fal.run/${endpoint}/requests/${requestId}`;
  return json(200, {
    request_id: requestId,
    status: "IN_QUEUE",
    queue_position: 0,
    response_url: base,
    status_url: `${base}/status`,
    cancel_url: `${base}/cancel`,
  });
}

// ---------- OpenRouter ----------

/** Fixed answers that keep the content rules (no testimonials, medical or income claims). */
function textAnswer(schema: string, prompt: string): unknown {
  switch (schema) {
    case "ad_script": {
      const count = Number(/Write (\d+) hooks/.exec(prompt)?.[1] ?? 5);
      const hooks = [
        "Mornings are busy. Your routine can be simple.",
        "One light step after cleansing.",
        "Looking for a serum that feels light?",
        "Here is a routine that takes one minute.",
        "Small bottle, simple routine.",
      ];
      return {
        hooks: Array.from({ length: count }, (_, index) => ({
          style: "question",
          text: hooks[index % hooks.length],
        })),
        body: `Meet ${PRODUCT.name}. It is light, it soaks in fast and it fits into a busy morning. Use it after cleansing and before sunscreen.`,
        cta: "Tap Shop Now to see it.",
      };
    }
    case "ad_hook":
      return { hook: `A fresh start for busy mornings, take ${textCalls.length}.` };
    case "moderation":
      return { flags: [] };
    case "product_summary":
      return {
        benefits: ["Light texture", "Soaks in fast"],
        targetCustomer: "People who want a simple morning routine",
        painPoints: ["Heavy creams feel sticky"],
      };
    case "broll_prompts": {
      const count = Number(/Write (\d+) clip prompts/.exec(prompt)?.[1] ?? 2);
      return {
        prompts: Array.from(
          { length: count },
          (_, index) =>
            `Slow close-up of the serum bottle on a bright bathroom shelf, soft morning light, shot ${index + 1}.`,
        ),
      };
    }
    case "enhanced_prompt":
      return { prompt: "The product on a bright, simple background, soft daylight." };
    default:
      return {};
  }
}

function openRouter(body: Buffer) {
  const request = JSON.parse(body.toString("utf8")) as {
    model?: string;
    messages?: { role: string; content: string }[];
    response_format?: { json_schema?: { name?: string } };
  };
  const schema = request.response_format?.json_schema?.name ?? "";
  textCalls.push(schema);
  const prompt = request.messages?.find((message) => message.role === "user")?.content ?? "";
  return json(200, {
    id: `gen-${randomUUID()}`,
    model: request.model ?? "fake/model",
    choices: [
      {
        finish_reason: "stop",
        message: { role: "assistant", content: JSON.stringify(textAnswer(schema, prompt)) },
      },
    ],
    usage: { prompt_tokens: 10, completion_tokens: 10, cost: 0 },
  });
}

// ---------- the shop ----------

function shop(rest: string) {
  if (rest === "/products/glow-serum") {
    const image = "https://shop.example.com/images/serum.png";
    const product = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: PRODUCT.name,
      brand: { "@type": "Brand", name: PRODUCT.brand },
      description: PRODUCT.description,
      image: [image],
      offers: { "@type": "Offer", price: PRODUCT.price, priceCurrency: "INR" },
    };
    return send(
      200,
      "text/html; charset=utf-8",
      `<!doctype html><html><head><title>${PRODUCT.name} – ${PRODUCT.brand}</title>
<meta property="og:title" content="${PRODUCT.name}"><meta property="og:image" content="${image}">
<script type="application/ld+json">${JSON.stringify(product)}</script></head>
<body><h1>${PRODUCT.name}</h1><img src="${image}" alt=""></body></html>`,
    );
  }
  if (rest === "/images/serum.png") return send(200, files.png.type, files.png.body);
  return send(404, "text/plain", "Not found");
}

// ---------- R2 (S3) ----------

const xml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function r2(request: IncomingMessage, url: URL, rest: string, body: Buffer) {
  const path = decodeURIComponent(rest.replace(/^\/+/, ""));
  const [bucket] = path.split("/");

  if (request.method === "POST" && url.searchParams.has("delete")) {
    const keys = [...body.toString("utf8").matchAll(/<Key>([^<]+)<\/Key>/g)].map((match) =>
      match[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"),
    );
    for (const key of keys) objects.delete(`${bucket}/${key}`);
    return send(
      200,
      "application/xml",
      `<?xml version="1.0" encoding="UTF-8"?><DeleteResult>${keys
        .map((key) => `<Deleted><Key>${xml(key)}</Key></Deleted>`)
        .join("")}</DeleteResult>`,
    );
  }
  if (request.method === "GET" && url.searchParams.get("list-type") === "2") {
    const prefix = `${bucket}/${url.searchParams.get("prefix") ?? ""}`;
    const found = [...objects.entries()].filter(([key]) => key.startsWith(prefix));
    return send(
      200,
      "application/xml",
      `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${xml(bucket)}</Name><KeyCount>${found.length}</KeyCount><IsTruncated>false</IsTruncated>${found
        .map(
          ([key, object]) =>
            `<Contents><Key>${xml(key.slice(bucket.length + 1))}</Key><Size>${object.body.length}</Size></Contents>`,
        )
        .join("")}</ListBucketResult>`,
    );
  }
  if (request.method === "PUT") {
    const meta: Record<string, string> = {};
    for (const [name, value] of Object.entries(request.headers)) {
      if (name.startsWith("x-amz-meta-") && typeof value === "string") meta[name] = value;
    }
    objects.set(path, {
      body,
      type: request.headers["content-type"] ?? "application/octet-stream",
      meta,
    });
    return send(200, "text/plain", "", {
      etag: `"${createHash("md5").update(body).digest("hex")}"`,
    });
  }
  if (request.method === "DELETE") {
    objects.delete(path);
    return send(204, "text/plain", "");
  }
  const object = objects.get(path);
  if (!object) return send(404, "application/xml", "<Error><Code>NoSuchKey</Code></Error>");
  return send(200, object.type, request.method === "HEAD" ? "" : object.body, {
    "content-length": String(object.body.length),
    etag: `"${createHash("md5").update(object.body).digest("hex")}"`,
    "last-modified": new Date().toUTCString(),
    ...object.meta,
  });
}

// ---------- server ----------

type Reply = {
  status: number;
  type: string;
  body: string | Buffer;
  headers?: Record<string, string>;
};
const send = (
  status: number,
  type: string,
  body: string | Buffer,
  headers: Record<string, string> = {},
): Reply => ({ status, type, body, headers });
const json = (status: number, value: unknown) =>
  send(status, "application/json", JSON.stringify(value));

function route(request: IncomingMessage, url: URL, body: Buffer): Reply {
  const [, host = "", ...parts] = url.pathname.split("/");
  const rest = `/${parts.join("/")}`;
  if (host === "__control") {
    if (rest === "/health") return json(200, { ok: true });
    if (rest === "/fail" && request.method === "POST") {
      failNext.push(String((JSON.parse(body.toString("utf8")) as { endpoint: string }).endpoint));
      return json(200, { ok: true });
    }
    if (rest === "/state") {
      return json(200, {
        falJobs: [...falJobs.entries()].map(([id, job]) => ({
          id,
          endpoint: job.endpoint,
          failed: Boolean(job.error),
        })),
        webhooks,
        textCalls,
        emails: emails.length,
      });
    }
  }
  if (host === "queue.fal.run") return fal(request, url, rest, body);
  if (host === "rest.fal.ai" && rest === "/.well-known/jwks.json") {
    return json(200, { keys: [{ ...publicJwk, kid: "e2e", use: "sig" }] });
  }
  if (host === "fal.media") {
    const extension = rest.split(".").pop() as keyof typeof files;
    const file = files[extension];
    return file ? send(200, file.type, file.body) : send(404, "text/plain", "Not found");
  }
  if (host === "openrouter.ai" && request.method === "POST") return openRouter(body);
  if (host === "api.resend.com" && request.method === "POST") {
    emails.push(JSON.parse(body.toString("utf8")));
    return json(200, { id: randomUUID() });
  }
  if (host === "shop.example.com") return shop(rest);
  if (host === "r2") return r2(request, url, rest, body);
  return json(404, { detail: `The fake services don't know ${host}${rest}` });
}

function reply(response: ServerResponse, { status, type, body, headers = {} }: Reply) {
  response.writeHead(status, {
    "content-type": type,
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, PUT, POST, DELETE, HEAD",
    "access-control-allow-headers": "*",
    "access-control-expose-headers": "etag",
    ...headers,
  });
  response.end(body);
}

createServer((request, response) => {
  const chunks: Buffer[] = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    try {
      const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
      if (request.method === "OPTIONS") return reply(response, send(204, "text/plain", ""));
      reply(response, route(request, url, Buffer.concat(chunks)));
    } catch (error) {
      console.error("Fake services:", error);
      reply(response, json(500, { detail: (error as Error).message }));
    }
  });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Fake services on http://127.0.0.1:${PORT}`);
});
