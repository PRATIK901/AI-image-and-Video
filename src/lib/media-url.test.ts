import { describe, expect, it } from "vitest";
import { mediaUrl, outputUrls } from "./media-url";

describe("mediaUrl / outputUrls", () => {
  it("joins the public address and an encoded key", () => {
    expect(mediaUrl("https://cdn.example.com/", "workspaces/w 1/ad#1.mp4")).toBe(
      "https://cdn.example.com/workspaces/w%201/ad%231.mp4",
    );
  });

  it("maps finished formats to addresses, skipping anything else", () => {
    expect(outputUrls("https://cdn", { "9:16": "a.mp4", "1:1": "", x: 3 })).toEqual({
      "9:16": "https://cdn/a.mp4",
    });
    expect(outputUrls("https://cdn", null)).toEqual({});
  });
});
