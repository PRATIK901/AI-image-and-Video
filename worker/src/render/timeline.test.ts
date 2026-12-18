import { describe, expect, it } from "vitest";
import { END_CARD_SECONDS, frameSizes, planTimeline } from "./timeline";

describe("planTimeline", () => {
  it("plays hook, body, end card in order", () => {
    const timeline = planTimeline({ hook: 3, body: 15, broll: [5, 5], endCard: true });
    expect(timeline.hook).toEqual({ start: 0, duration: 3 });
    expect(timeline.body).toEqual({ start: 3, duration: 15 });
    expect(timeline.endCard).toEqual({ start: 18, duration: END_CARD_SECONDS });
    expect(timeline.total).toBe(18 + END_CARD_SECONDS);
  });

  it("spreads cutaways over the body, away from its start and end, full then picture-in-picture", () => {
    const { cutaways } = planTimeline({ hook: 3, body: 15, broll: [5, 5], endCard: false });
    expect(cutaways.map((item) => [item.clip, item.layout])).toEqual([
      [0, "full"],
      [1, "pip"],
    ]);
    for (const item of cutaways) {
      expect(item.start).toBeGreaterThanOrEqual(1);
      expect(item.start + item.duration).toBeLessThanOrEqual(15 - 1.5);
      expect(item.duration).toBeLessThanOrEqual(2.8);
    }
    expect(cutaways[1].start).toBeGreaterThan(cutaways[0].start + cutaways[0].duration);
  });

  it("skips cutaways in a short body, too-short clips, and the end card when off", () => {
    expect(planTimeline({ hook: 2, body: 3, broll: [5], endCard: false }).cutaways).toEqual([]);
    expect(
      planTimeline({ hook: 2, body: 10, broll: [0.5, 5], endCard: false }).cutaways.map(
        (c) => c.clip,
      ),
    ).toEqual([1]);
    const plain = planTimeline({ hook: 2, body: 10, broll: [], endCard: false });
    expect(plain.endCard).toBeNull();
    expect(plain.total).toBe(12);
  });

  it("knows the 3 frame sizes", () => {
    expect(frameSizes["9:16"]).toEqual({ width: 1080, height: 1920 });
    expect(frameSizes["4:5"]).toEqual({ width: 1080, height: 1350 });
    expect(frameSizes["1:1"]).toEqual({ width: 1080, height: 1080 });
  });
});
