import { describe, expect, it } from "vitest";
import { isSlowConnection, pickVideo, playMode } from "@/lib/video-rules";

describe("playMode", () => {
  it("shows only posters with data saver or on 2G", () => {
    expect(playMode({ saveData: true }, false)).toBe("none");
    expect(playMode({ effectiveType: "2g" }, true)).toBe("none");
    expect(playMode({ effectiveType: "slow-2g", type: "wifi" }, false)).toBe("none");
  });
  it("plays one at a time on phones, mobile data and 3G", () => {
    expect(playMode(undefined, true)).toBe("one"); // iPhone: says nothing
    expect(playMode({ type: "wifi", effectiveType: "4g" }, true)).toBe("one");
    expect(playMode({ type: "cellular", effectiveType: "4g" }, false)).toBe("one");
    expect(playMode({ effectiveType: "3g" }, false)).toBe("one");
  });
  it("plays all visible ones on a computer with a good connection", () => {
    expect(playMode(undefined, false)).toBe("all");
    expect(playMode({ effectiveType: "4g", saveData: false }, false)).toBe("all");
  });
});

describe("isSlowConnection", () => {
  it("is slow on data saver, 2G and 3G only", () => {
    expect(isSlowConnection({ saveData: true, effectiveType: "4g" })).toBe(true);
    expect(isSlowConnection({ effectiveType: "3g" })).toBe(true);
    expect(isSlowConnection({ effectiveType: "4g" })).toBe(false);
    expect(isSlowConnection(undefined)).toBe(false);
  });
});

describe("pickVideo", () => {
  it("picks the fully visible video nearest the middle", () => {
    const videos = [
      { id: "top", visible: 1, distance: 0.4 },
      { id: "middle", visible: 1, distance: 0.1 },
      { id: "cut", visible: 0.6, distance: 0.1 },
    ];
    expect(pickVideo(videos, null)).toBe("middle");
  });
  it("plays nothing when every video is mostly off screen", () => {
    expect(pickVideo([{ id: "a", visible: 0.4, distance: 0 }], "a")).toBeNull();
    expect(pickVideo([], null)).toBeNull();
  });
  it("keeps the playing one for small differences, switches for big ones", () => {
    const near = { id: "near", visible: 1, distance: 0.1 };
    expect(pickVideo([{ id: "now", visible: 1, distance: 0.3 }, near], "now")).toBe("now");
    expect(pickVideo([{ id: "now", visible: 0.7, distance: 0.5 }, near], "now")).toBe("near");
  });
});
