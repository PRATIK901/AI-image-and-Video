import { afterEach, describe, expect, it, vi } from "vitest";

// The end-to-end tests' switch: off unless E2E_FAKE_SERVICES_URL is set, only for a fake server
// on this machine, and never on Vercel.

vi.mock("server-only", () => ({}));
const { fakeServicesUrl, throughFakeServices } = await import("./fake-services");

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("throughFakeServices", () => {
  it("changes nothing when the switch is off (always, outside the tests)", () => {
    vi.stubEnv("E2E_FAKE_SERVICES_URL", "");
    expect(fakeServicesUrl()).toBeNull();
    expect(throughFakeServices("https://queue.fal.run/fal-ai/flashtalk?fal_webhook=x")).toBe(
      "https://queue.fal.run/fal-ai/flashtalk?fal_webhook=x",
    );
  });

  it("sends every outside address to the fake server as /<host>/<path>", () => {
    vi.stubEnv("E2E_FAKE_SERVICES_URL", "http://127.0.0.1:4010");
    expect(throughFakeServices("https://queue.fal.run/fal-ai/flashtalk?fal_webhook=x")).toBe(
      "http://127.0.0.1:4010/queue.fal.run/fal-ai/flashtalk?fal_webhook=x",
    );
    expect(throughFakeServices("https://openrouter.ai/api/v1/chat/completions")).toBe(
      "http://127.0.0.1:4010/openrouter.ai/api/v1/chat/completions",
    );
  });

  it("refuses an address that isn't on this machine", () => {
    vi.stubEnv("E2E_FAKE_SERVICES_URL", "https://fake.example.com");
    expect(() => fakeServicesUrl()).toThrow(/E2E_FAKE_SERVICES_URL/);
  });

  it("refuses to run on Vercel", () => {
    vi.stubEnv("E2E_FAKE_SERVICES_URL", "http://127.0.0.1:4010");
    vi.stubEnv("VERCEL", "1");
    expect(() => fakeServicesUrl()).toThrow(/never on Vercel/);
  });
});
