import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// safeFetch against a real little web server on this machine. Normally 127.0.0.1 is blocked,
// so most tests allow it on purpose; the blocking tests switch the real check back on.

vi.mock("server-only", () => ({}));
const allowLocal = vi.hoisted(() => ({ on: true }));
vi.mock("@/lib/network-address", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/network-address")>();
  return {
    ...real,
    isPublicAddress: (address: string) =>
      (allowLocal.on && address === "127.0.0.1") || real.isPublicAddress(address),
  };
});

const { safeFetch, checkFetchUrl } = await import("./safe-fetch");

let server: Server;
let base = "";
const MB = 1024 * 1024;

beforeAll(async () => {
  server = createServer((request, response) => {
    const path = request.url ?? "/";
    if (path === "/page") {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      response.end("<title>Serum ₹499</title>");
    } else if (path === "/gzip") {
      response.writeHead(200, { "Content-Type": "text/html", "Content-Encoding": "gzip" });
      response.end(gzipSync("<title>Zipped</title>"));
    } else if (path.startsWith("/hop/")) {
      const left = Number(path.slice(5));
      response.writeHead(302, { Location: left > 0 ? `/hop/${left - 1}` : "/page" });
      response.end();
    } else if (path === "/to-metadata") {
      response.writeHead(301, { Location: "http://169.254.169.254/latest/meta-data/" });
      response.end();
    } else if (path === "/big") {
      response.writeHead(200, { "Content-Type": "text/html" });
      response.end("x".repeat(3 * MB + 10)); // no content-length check: streamed
    } else if (path === "/zip-bomb") {
      response.writeHead(200, { "Content-Type": "text/html", "Content-Encoding": "gzip" });
      response.end(gzipSync(Buffer.alloc(4 * MB, 120))); // tiny zipped, 4 MB unzipped
    } else if (path === "/slow") {
      setTimeout(() => response.end("late"), 2000);
    } else if (path === "/shop.example.com/product?id=7") {
      // the end-to-end tests' fake server: addresses arrive as /<host>/<path>
      response.writeHead(200, { "Content-Type": "text/html" });
      response.end("<title>Fake shop</title>");
    } else if (path === "/forbidden") {
      response.writeHead(403);
      response.end("no bots");
    } else {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  allowLocal.on = true;
});

const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("expected safeFetch to fail");
    },
    (error: unknown) => error as { code: string; status?: number },
  );

describe("safeFetch", () => {
  it("reads a page and its text", async () => {
    const page = await safeFetch(`${base}/page`);
    expect(page.status).toBe(200);
    expect(page.contentType).toBe("text/html");
    expect(page.text()).toBe("<title>Serum ₹499</title>");
  });

  it("unzips gzip pages", async () => {
    expect((await safeFetch(`${base}/gzip`)).text()).toBe("<title>Zipped</title>");
  });

  it("follows up to 3 redirects and reports the final address", async () => {
    const page = await safeFetch(`${base}/hop/2`); // hop/2 → hop/1 → hop/0 → page
    expect(page.url).toBe(`${base}/page`);
  });

  it("stops after 3 redirects", async () => {
    const error = await failure(safeFetch(`${base}/hop/3`));
    expect(error.code).toBe("TOO_MANY_REDIRECTS");
  });

  it("checks every redirect: a jump to cloud metadata is blocked", async () => {
    const error = await failure(safeFetch(`${base}/to-metadata`));
    expect(error.code).toBe("BLOCKED");
  });

  it("stops reading past 3 MB, also when the page is zipped", async () => {
    expect((await failure(safeFetch(`${base}/big`))).code).toBe("TOO_BIG");
    expect((await failure(safeFetch(`${base}/zip-bomb`))).code).toBe("TOO_BIG");
  });

  it("gives up after the time limit", async () => {
    const error = await failure(safeFetch(`${base}/slow`, { timeoutMs: 300 }));
    expect(error.code).toBe("TIMEOUT");
  });

  it("reports HTTP errors with their status", async () => {
    const error = await failure(safeFetch(`${base}/forbidden`));
    expect(error).toMatchObject({ code: "HTTP_ERROR", status: 403 });
  });

  it("blocks this machine when local addresses aren't allowed (the real rule)", async () => {
    allowLocal.on = false;
    expect((await failure(safeFetch(`${base}/page`))).code).toBe("BLOCKED");
  });

  it("blocks a domain whose DNS answer is a private address", async () => {
    allowLocal.on = false;
    // localtest.me is a public domain that points to 127.0.0.1: caught at connection time.
    const error = await failure(safeFetch("http://localtest.me/"));
    expect(["BLOCKED", "NETWORK"]).toContain(error.code); // NETWORK if there's no DNS here
  });
});

describe("safeFetch in end-to-end test mode (E2E_FAKE_SERVICES_URL)", () => {
  it("sends the request to the fake server, but every address check still runs", async () => {
    allowLocal.on = false; // the real rule
    vi.stubEnv("E2E_FAKE_SERVICES_URL", base);
    try {
      const page = await safeFetch("https://shop.example.com/product?id=7");
      expect(page.url).toBe("https://shop.example.com/product?id=7");
      expect(page.text()).toBe("<title>Fake shop</title>");
      expect((await failure(safeFetch("http://127.0.0.1/"))).code).toBe("BLOCKED");
      expect((await failure(safeFetch("http://169.254.169.254/"))).code).toBe("BLOCKED");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("checkFetchUrl", () => {
  it("accepts public http(s) addresses", () => {
    expect(checkFetchUrl("https://glowlabs.in/products/serum").hostname).toBe("glowlabs.in");
  });

  it.each([
    ["ftp://glowlabs.in/file", "BAD_URL"],
    ["file:///etc/passwd", "BAD_URL"],
    ["javascript:alert(1)", "BAD_URL"],
    ["not a link", "BAD_URL"],
    ["https://user:pass@glowlabs.in/", "BAD_URL"],
    ["http://localhost:3000/", "BLOCKED"],
    ["http://127.0.0.1/", "BLOCKED"],
    ["http://2130706433/", "BLOCKED"], // 127.0.0.1 written as a number
    ["http://0x7f.1/", "BLOCKED"],
    ["http://[::1]/", "BLOCKED"],
    ["http://169.254.169.254/latest/meta-data/", "BLOCKED"],
    ["http://10.0.0.5/admin", "BLOCKED"],
    ["http://metadata/computeMetadata/v1/", "BLOCKED"],
    // more spellings of this machine, private networks and cloud metadata
    ["https://glowlabs.in@127.0.0.1/", "BAD_URL"], // a shop name before "@" is only a user name
    ["http://LOCALHOST./", "BLOCKED"], // capitals and a trailing dot
    ["http://127.1/", "BLOCKED"], // short form of 127.0.0.1
    ["http://017700000001/", "BLOCKED"], // 127.0.0.1 in octal
    ["http://0.0.0.0/", "BLOCKED"],
    ["http://[::ffff:127.0.0.1]/", "BLOCKED"], // IPv4 inside IPv6
    ["http://[::ffff:a9fe:a9fe]/", "BLOCKED"], // 169.254.169.254 inside IPv6, in hex
    ["http://[fd00::1]/", "BLOCKED"], // private IPv6
    ["http://100.64.0.1/", "BLOCKED"], // carrier-grade NAT
    ["http://metadata.google.internal/", "BLOCKED"],
    ["http://printer.local/", "BLOCKED"],
  ])("refuses %s", (url, code) => {
    allowLocal.on = false;
    expect(() => checkFetchUrl(url)).toThrow(expect.objectContaining({ code }));
  });
});
