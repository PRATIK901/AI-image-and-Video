import { beforeEach, describe, expect, it, vi } from "vitest";

const confetti = vi.hoisted(() => vi.fn());
vi.mock("@/lib/confetti", () => ({ confetti }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { celebrateFirstAd } from "@/lib/first-ad";

describe("celebrateFirstAd", () => {
  beforeEach(() => {
    confetti.mockClear();
    const saved = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
  });

  it("celebrates once per workspace", async () => {
    expect(celebrateFirstAd("a")).toBe(true);
    expect(celebrateFirstAd("a")).toBe(false); // the page was reloaded
    expect(celebrateFirstAd("b")).toBe(true);
    // the confetti code is loaded on demand, so it runs a moment later
    await vi.waitFor(() => expect(confetti).toHaveBeenCalledTimes(2));
  });

  it("stays quiet when the browser blocks storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(celebrateFirstAd("a")).toBe(false);
    expect(confetti).not.toHaveBeenCalled();
  });
});
