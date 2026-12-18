import { describe, expect, it } from "vitest";
import {
  checkUploadFile,
  describeTypes,
  isUploadKeyOf,
  newUploadKey,
  sniffImageType,
  storageKeys,
  uploadRequestSchema,
} from "@/lib/uploads";

const WS = "11111111-1111-4111-8111-111111111111";
const MB = 1024 * 1024;

describe("checkUploadFile", () => {
  it("accepts allowed images within the size limit", () => {
    expect(checkUploadFile("logo", { type: "image/png", size: MB })).toBeNull();
    expect(checkUploadFile("productPhoto", { type: "image/webp", size: 9 * MB })).toBeNull();
  });

  it("refuses other types, SVG included", () => {
    expect(checkUploadFile("logo", { type: "image/svg+xml", size: 100 })).toBe(
      "Logo must be a JPG, PNG or WebP image.",
    );
    expect(checkUploadFile("productPhoto", { type: "application/pdf", size: 100 })).toMatch(/JPG/);
  });

  it("refuses empty and too-big files, saying the limit", () => {
    expect(checkUploadFile("logo", { type: "image/png", size: 0 })).toBe("This file is empty.");
    expect(checkUploadFile("logo", { type: "image/png", size: 3 * MB })).toBe(
      "Logo must be 2 MB or smaller (this one is 3 MB).",
    );
  });
});

describe("uploadRequestSchema", () => {
  const valid = { workspaceId: WS, kind: "logo", contentType: "image/png", size: 5000 };

  it("accepts a valid request", () => {
    expect(uploadRequestSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["unknown kind", { ...valid, kind: "video" }],
    ["bad workspace id", { ...valid, workspaceId: "../other" }],
    ["too big", { ...valid, size: 50 * MB }],
    ["wrong type", { ...valid, contentType: "text/html" }],
    ["fractional size", { ...valid, size: 1.5 }],
  ])("refuses %s", (_name, body) => {
    expect(uploadRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("keys", () => {
  it("puts browser uploads in the workspace folder with a random name", () => {
    const key = newUploadKey(WS, "productPhoto", "image/jpeg");
    expect(key).toMatch(new RegExp(`^workspaces/${WS}/products/[0-9a-f-]{36}\\.jpg$`));
    expect(newUploadKey(WS, "productPhoto", "image/jpeg")).not.toBe(key);
    expect(newUploadKey(WS, "logo", "image/png")).toMatch(/\/logos\/.+\.png$/);
  });

  it("recognises only this workspace's uploads of that kind", () => {
    const key = newUploadKey(WS, "logo", "image/png");
    expect(isUploadKeyOf(key, WS, "logo")).toBe(true);
    expect(isUploadKeyOf(key, WS, "productPhoto")).toBe(false);
    expect(isUploadKeyOf(key, "22222222-2222-4222-8222-222222222222", "logo")).toBe(false);
    expect(isUploadKeyOf(`workspaces/${WS}/logos/../../other/x.png`, WS, "logo")).toBe(false);
    expect(isUploadKeyOf(`workspaces/${WS}/renders/v/final.mp4`, WS, "logo")).toBe(false);
  });

  it("builds the server folders", () => {
    expect(storageKeys.render(WS, "v1", "final.mp4")).toBe(`workspaces/${WS}/renders/v1/final.mp4`);
    expect(storageKeys.presenter("riya/face.png")).toBe("presenters/riya/face.png");
    expect(storageKeys.voiceSample("ananya.mp3")).toBe("voices/samples/ananya.mp3");
  });

  it("describes the allowed types for people", () => {
    expect(describeTypes("logo")).toBe("JPG, PNG or WebP");
  });
});

describe("sniffImageType", () => {
  const bytes = (...values: number[]) => new Uint8Array([...values, 0, 0, 0, 0, 0, 0, 0, 0]);

  it("recognises JPG, PNG and WebP by their first bytes", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
  });

  it("refuses everything else, whatever the server claimed", () => {
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns="))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<!doctype html>"))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});
