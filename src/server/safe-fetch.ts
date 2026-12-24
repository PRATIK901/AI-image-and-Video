import "server-only";

import { lookup as dnsLookup } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { siteConfig } from "@config/site";
import { publicEnv } from "@/lib/env";
import { fakeServicesUrl, throughFakeServices } from "@/lib/fake-services";
import { isInternalHostname, isPublicAddress } from "@/lib/network-address";

// Fetches a page or image from an address a USER gave us (e.g. a product link), safely:
// - only http:// and https://, no "user:password@" in the address
// - never connects to this machine or a private / internal network (SSRF protection). The
//   check runs on the address the connection really uses (custom DNS lookup), so a domain
//   that points to 127.0.0.1, or changes its answer between check and use, is still blocked.
// - stops after a time limit and a size limit, and follows only a few redirects (each one is
//   checked again).
// Never use plain fetch() for user-given addresses.

const MB = 1024 * 1024;

/** Limits for reading a product page (Prompt 23: 5 s, 3 MB, max 3 redirects). */
export const PAGE_LIMITS = { timeoutMs: 5000, maxBytes: 3 * MB, maxRedirects: 3 };

export type SafeFetchErrorCode =
  "BAD_URL" | "BLOCKED" | "TIMEOUT" | "TOO_BIG" | "TOO_MANY_REDIRECTS" | "HTTP_ERROR" | "NETWORK";

export class SafeFetchError extends Error {
  constructor(
    message: string,
    readonly code: SafeFetchErrorCode,
    /** The HTTP status for HTTP_ERROR (e.g. 403 when a shop blocks automated visitors). */
    readonly status?: number,
  ) {
    super(message);
    this.name = "SafeFetchError";
  }
}

export type SafeFetchOptions = {
  /** For the whole request, redirects included. Default 5 s. */
  timeoutMs?: number;
  /** Largest body we read (after unzipping). Default 3 MB. */
  maxBytes?: number;
  /** Default 3. */
  maxRedirects?: number;
  /** Accept header, e.g. "image/*". Default: web pages and JSON. */
  accept?: string;
};

export type SafeResponse = {
  /** The final address, after redirects. */
  url: string;
  status: number;
  /** e.g. "text/html" (no parameters), or null. */
  contentType: string | null;
  body: Buffer;
  /** The body as text, in the page's character set (default UTF-8). */
  text(): string;
};

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

/** Says who we are; shops can see and allow (or block) us. Never includes user data. */
const USER_AGENT = `Mozilla/5.0 (compatible; ${siteConfig.name}-ProductImport/1.0; +${publicEnv.NEXT_PUBLIC_APP_URL})`;

/** Throws unless `raw` is an http(s) address on a public host. */
export function checkFetchUrl(raw: string | URL): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new SafeFetchError("That isn't a web address.", "BAD_URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SafeFetchError("Only http:// and https:// links are allowed.", "BAD_URL");
  }
  if (url.username || url.password) {
    throw new SafeFetchError("Links with a user name or password aren't allowed.", "BAD_URL");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const allowed = isIP(host) ? isPublicAddress(host) : !isInternalHostname(host);
  if (!allowed) throw new SafeFetchError("That address isn't on the public internet.", "BLOCKED");
  return url;
}

/** DNS lookup that refuses names pointing to a non-public address (all answers are checked). */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
      return callback(
        new SafeFetchError("That address isn't on the public internet.", "BLOCKED"),
        "",
        0,
      );
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

function requestOnce(url: URL, accept: string, signal: AbortSignal) {
  // end-to-end tests: the fake shop on this machine (every address check above still ran)
  const fake = fakeServicesUrl() ? new URL(throughFakeServices(url.href)) : null;
  return new Promise<IncomingMessage>((resolve, reject) => {
    const target = fake ?? url;
    const client = target.protocol === "https:" ? https : http;
    const request = client.request(
      target,
      {
        method: "GET",
        headers: {
          "User-Agent": USER_AGENT,
          Accept: accept,
          "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
        },
        ...(!fake && { lookup: safeLookup }),
        agent: false, // a fresh connection each time (no reused sockets)
        signal,
      },
      resolve,
    );
    request.on("error", reject);
    request.end();
  });
}

function decoded(response: IncomingMessage): Readable {
  const encoding = (response.headers["content-encoding"] ?? "identity").toLowerCase().trim();
  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? createGunzip()
      : encoding === "deflate"
        ? createInflate()
        : encoding === "br"
          ? createBrotliDecompress()
          : null;
  if (!decoder) {
    if (encoding !== "identity") {
      throw new SafeFetchError(`Unsupported encoding "${encoding}".`, "NETWORK");
    }
    return response;
  }
  response.on("error", (error) => decoder.destroy(error));
  return response.pipe(decoder);
}

/** Reads the body, stopping as soon as it grows past `maxBytes` (also protects from zip bombs). */
async function readBody(response: IncomingMessage, maxBytes: number) {
  const declared = Number(response.headers["content-length"]);
  if (declared > maxBytes) {
    response.destroy();
    throw new SafeFetchError("The file is too big.", "TOO_BIG");
  }
  const stream = decoded(response);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) {
      stream.destroy();
      response.destroy();
      throw new SafeFetchError("The file is too big.", "TOO_BIG");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function textOf(body: Buffer, contentTypeHeader: string | undefined) {
  const charset = /charset=["']?([\w-]+)/i.exec(contentTypeHeader ?? "")?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body); // unknown charset name
  }
}

/**
 * GET a user-given address safely (see the top of this file). Throws SafeFetchError; an HTTP
 * error status (4xx / 5xx) is thrown as HTTP_ERROR with the status.
 */
export async function safeFetch(
  raw: string,
  options: SafeFetchOptions = {},
): Promise<SafeResponse> {
  const timeoutMs = options.timeoutMs ?? PAGE_LIMITS.timeoutMs;
  const maxBytes = options.maxBytes ?? PAGE_LIMITS.maxBytes;
  const maxRedirects = options.maxRedirects ?? PAGE_LIMITS.maxRedirects;
  const accept =
    options.accept ?? "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5";
  const signal = AbortSignal.timeout(timeoutMs);

  let url = checkFetchUrl(raw);
  try {
    for (let redirects = 0; ; redirects++) {
      const response = await requestOnce(url, accept, signal);
      const status = response.statusCode ?? 0;

      if (REDIRECTS.has(status) && response.headers.location) {
        response.resume(); // throw the redirect page away
        if (redirects >= maxRedirects) {
          throw new SafeFetchError("The link redirects too many times.", "TOO_MANY_REDIRECTS");
        }
        url = checkFetchUrl(new URL(response.headers.location, url));
        continue;
      }
      if (status < 200 || status >= 300) {
        response.resume();
        throw new SafeFetchError(`The site answered with error ${status}.`, "HTTP_ERROR", status);
      }

      const body = await readBody(response, maxBytes);
      const header = response.headers["content-type"];
      return {
        url: url.toString(),
        status,
        contentType: header?.split(";")[0].trim().toLowerCase() || null,
        body,
        text: () => textOf(body, header),
      };
    }
  } catch (error) {
    if (error instanceof SafeFetchError) throw error;
    if (signal.aborted) throw new SafeFetchError("The site took too long to answer.", "TIMEOUT");
    // A blocked DNS answer arrives wrapped in the request's error.
    const cause = (error as { cause?: unknown }).cause;
    if (cause instanceof SafeFetchError) throw cause;
    throw new SafeFetchError(
      `Couldn't reach the site (${(error as Error).message ?? "network error"}).`,
      "NETWORK",
    );
  }
}
