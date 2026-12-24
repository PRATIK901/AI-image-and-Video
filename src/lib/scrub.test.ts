import { describe, expect, it } from "vitest";
import { FILTERED, scrubDeep, scrubText } from "./scrub";

const jwt =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.c2lnbmF0dXJlLXBhcnQtaGVyZQ";

describe("scrubText", () => {
  it("removes tokens, keys, signed-link values and emails", () => {
    const text = [
      `apikey ${jwt}`,
      "Authorization: Bearer abc.def-ghi_jkl",
      "OPENROUTER sk-or-v1-0123456789abcdef",
      "posthog phs_0123456789abcdefghij",
      "https://r2.example/file.mp4?X-Amz-Credential=AKIA123&X-Amz-Signature=deadbeef&ok=1",
      "/auth/callback?code=4f9a1c&next=/app",
      "secret 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      "write to priya.k+ads@shop.example.in please",
    ].join("\n");
    const result = scrubText(text);
    expect(result).not.toContain("eyJhbGci");
    expect(result).toContain(`Bearer ${FILTERED}`);
    expect(result).not.toContain("sk-or-v1");
    expect(result).not.toContain("phs_0123");
    expect(result).not.toContain("AKIA123");
    expect(result).not.toContain("deadbeef");
    expect(result).toContain("ok=1");
    expect(result).toContain(`code=${FILTERED}&next=/app`);
    expect(result).not.toContain("9f86d081");
    expect(result).not.toContain("priya");
  });

  it("keeps ordinary error text, versions and addresses", () => {
    const text = "TypeError: Cannot read properties of undefined (at next@16.5.2, /app/ads/123)";
    expect(scrubText(text)).toBe(text);
  });
});

describe("scrubDeep", () => {
  it("blanks secret fields and scrubs nested text, keeping report ids", () => {
    const eventId = "0123456789abcdef0123456789abcdef";
    const event = {
      event_id: eventId,
      contexts: { trace: { trace_id: eventId, span_id: "0123456789abcdef" } },
      request: {
        url: "https://app.example/api/x?token=abc123",
        headers: { Authorization: "Bearer xyz12345", Cookie: "sb-access=..." },
        data: { email: "a@b.co", password: "hunter2", note: "call 9000000000" },
      },
      extra: { list: [`key ${jwt}`] },
      user: { email: "someone@example.com" },
    };
    const clean = scrubDeep(event);
    expect(clean.event_id).toBe(eventId);
    expect(clean.contexts.trace.trace_id).toBe(eventId);
    expect(clean.request.url).toBe(`https://app.example/api/x?token=${FILTERED}`);
    expect(clean.request.headers).toEqual({ Authorization: FILTERED, Cookie: FILTERED });
    expect(clean.request.data.email).toBe(FILTERED);
    expect(clean.request.data.password).toBe(FILTERED);
    expect(clean.extra.list[0]).toBe(`key ${FILTERED}`);
    expect(clean.user.email).toBe(FILTERED);
    // the original is untouched
    expect(event.request.data.password).toBe("hunter2");
  });

  it("drops parts nested too deep", () => {
    expect(scrubDeep({ a: { b: { c: "x" } } }, 2)).toEqual({ a: { b: FILTERED } });
  });
});
