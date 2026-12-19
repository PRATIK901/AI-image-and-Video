import { crc32 as zlibCrc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { crc32, withAiMetadata } from "./ai-metadata";

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

/** A PNG chunk with its real CRC (from zlib). */
function pngChunk(type: string, data: number[]) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), Buffer.from(data)]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlibCrc32(body));
  return Buffer.concat([head, body, crc]);
}

/** A 1×1 PNG: signature, IHDR, IDAT, IEND. */
const PNG = new Uint8Array(
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]),
    pngChunk("IDAT", [0x78, 0x9c, 0x63, 0x60, 0, 0, 0, 2, 0, 1]),
    pngChunk("IEND", []),
  ]),
);

/** Reads PNG chunks and checks every CRC. */
function chunks(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found: { type: string; data: string }[] = [];
  for (let offset = 8; offset < bytes.byteLength;) {
    const length = view.getUint32(offset);
    const type = text(bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    expect(view.getUint32(offset + 8 + length)).toBe(
      crc32(bytes.subarray(offset + 4, offset + 8 + length)),
    );
    found.push({ type, data: text(data) });
    offset += 12 + length;
  }
  return found;
}

describe("crc32", () => {
  it("matches zlib", () => {
    const sample = new TextEncoder().encode("IEND and some text ✓");
    expect(crc32(sample)).toBe(zlibCrc32(sample));
  });
});

describe("withAiMetadata", () => {
  it("adds text chunks right after the PNG header, with valid CRCs", () => {
    const out = withAiMetadata(PNG, "AI-generated with YourBrand ✓");
    expect(chunks(out).map((chunk) => chunk.type)).toEqual([
      "IHDR",
      "tEXt",
      "tEXt",
      "IDAT",
      "IEND",
    ]);
    expect(chunks(out)[1]!.data).toBe("ai_generated\0true");
    expect(chunks(out)[2]!.data).toBe("Comment\0AI-generated with YourBrand ?");
    expect(chunks(PNG).map((chunk) => chunk.type)).toEqual(["IHDR", "IDAT", "IEND"]);
  });

  it("adds a comment segment after the JPEG start marker", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x02, 0xff, 0xd9]);
    const out = withAiMetadata(jpeg, "AI-generated");
    expect([...out.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xfe]);
    const length = (out[4]! << 8) | out[5]!;
    expect(text(out.subarray(6, 4 + length))).toBe("ai_generated=true; AI-generated");
    expect([...out.subarray(4 + length)]).toEqual([...jpeg.subarray(2)]);
  });

  it("never adds the note twice and leaves other files alone", () => {
    const once = withAiMetadata(PNG, "x");
    expect(withAiMetadata(once, "x")).toBe(once);
    const webp = new TextEncoder().encode("RIFF....WEBPVP8 ");
    expect(withAiMetadata(webp, "x")).toBe(webp);
  });
});
