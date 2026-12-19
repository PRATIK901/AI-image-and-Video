import { describe, expect, it } from "vitest";
import { visibleAiLabelDefault } from "@config/safety";
import { readAdDraft } from "./ad-draft";
import { blockedMessage, safetyTargets } from "./moderation";

describe("blockedMessage", () => {
  it("says politely why, quoting the words, each reason once", () => {
    expect(
      blockedMessage(
        [
          { category: "real_person", detail: "Virat Kohli says" },
          { category: "medical_claim", detail: "cures acne" },
          { category: "medical_claim", detail: "stops hair fall" },
        ],
        "These notes",
      ),
    ).toBe(
      "These notes can't be used: it names a real person (we only use AI presenters, never real people) (“Virat Kohli says”); and it makes a medical or body-result claim (cures, treats, prevents, “clinically proven”) (“cures acne”). Please change it and try again.",
    );
  });

  it("shortens long quotes and works without reasons", () => {
    const message = blockedMessage([{ category: "adult", detail: "x".repeat(200) }]);
    expect(message).toContain(`(“${"x".repeat(79)}…”)`);
    expect(blockedMessage([])).toBe("This text can't be used. Please change it and try again.");
  });
});

describe("safetyTargets", () => {
  const files = [
    { key: "a/output-1.png", url: "https://cdn/1.png", contentType: "image/png" },
    { key: "a/output-2.jpg", url: "https://cdn/2.jpg" },
    { key: "a/output-3.mp4", url: "https://cdn/3.mp4", contentType: "video/mp4" },
  ];

  it("checks every image of an image job", () => {
    expect(safetyTargets({ kind: "image", ad_project_id: null }, files)).toEqual({
      images: ["https://cdn/1.png", "https://cdn/2.jpg"],
      videos: [],
    });
  });

  it("checks a frame of studio videos, not an ad's own clips or voice-overs", () => {
    expect(safetyTargets({ kind: "broll", ad_project_id: null }, files).videos).toEqual([
      "https://cdn/3.mp4",
    ]);
    expect(safetyTargets({ kind: "broll", ad_project_id: "p" }, files)).toEqual({
      images: [],
      videos: [],
    });
    expect(safetyTargets({ kind: "voice", ad_project_id: null }, files).images).toEqual([]);
  });
});

describe("visible AI label", () => {
  it("is on by default for India", () => {
    expect(visibleAiLabelDefault({ country: "IN", currency: "USD" })).toBe(true);
    expect(visibleAiLabelDefault({ country: "US", currency: "USD" })).toBe(false);
    expect(visibleAiLabelDefault({ country: null, currency: "INR" })).toBe(true);
    expect(visibleAiLabelDefault({ country: null, currency: "USD" })).toBe(false);
  });

  it("stays on in drafts saved before the switch existed", () => {
    expect(readAdDraft({}).aiLabel).toBe(true);
    expect(readAdDraft({ aiLabel: false }).aiLabel).toBe(false);
    expect(readAdDraft({ aiLabel: "nope" }).aiLabel).toBe(true);
  });
});
