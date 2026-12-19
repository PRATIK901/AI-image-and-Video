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

// A tiny MP4 skeleton: ftyp, moov (one track with a 2-entry stco), mdat.
function box(type: string, ...parts: Uint8Array[]) {
  const body = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(8 + body);
  new DataView(out.buffer).setUint32(0, out.byteLength);
  out.set(new TextEncoder().encode(type), 4);
  let at = 8;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
}
const u32 = (...values: number[]) => {
  const out = new Uint8Array(values.length * 4);
  values.forEach((value, index) => new DataView(out.buffer).setUint32(index * 4, value));
  return out;
};
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.byteLength;
  }
  return out;
};
function mp4(offsets: number[]) {
  const stco = box("stco", u32(0, offsets.length, ...offsets));
  const moov = box("moov", box("trak", box("mdia", box("minf", box("stbl", stco)))));
  return join(box("ftyp", new TextEncoder().encode("isom")), moov, box("mdat", u32(7, 7)));
}
const stcoOffsets = (bytes: Uint8Array) => {
  const at = Buffer.from(bytes).indexOf("stco") + 4 + 8; // after type, version/flags + count
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return [view.getUint32(at), view.getUint32(at + 4)];
};

describe("withAiMetadata (MP4)", () => {
  it("adds a ©cmt comment in a new udta and moves the chunk offsets after the movie box", () => {
    const original = mp4([0, 0]);
    // the sample data starts after moov: point the offsets into mdat
    const mdatData = Buffer.from(original).indexOf("mdat") + 4;
    const file = mp4([mdatData, mdatData + 4]);
    const tagged = withAiMetadata(file, "AI-generated video");
    const added = tagged.byteLength - file.byteLength;
    expect(Buffer.from(tagged).includes("udta")).toBe(true);
    expect(Buffer.from(tagged).includes("ai_generated=true; AI-generated video")).toBe(true);
    expect(stcoOffsets(tagged)).toEqual([mdatData + added, mdatData + 4 + added]);
    // the movie box grew by exactly what was added
    const moovAt = Buffer.from(tagged).indexOf("moov") - 4;
    expect(new DataView(tagged.buffer).getUint32(moovAt)).toBe(
      new DataView(file.buffer).getUint32(moovAt) + added,
    );
    // never twice
    expect(withAiMetadata(tagged, "again")).toBe(tagged);
  });

  it("leaves offsets alone when the sample data comes before the movie box", () => {
    const stco = box("stco", u32(0, 1, 16));
    const moov = box("moov", box("trak", box("mdia", box("minf", box("stbl", stco)))));
    const file = join(box("ftyp", u32(1)), box("mdat", u32(9)), moov);
    const tagged = withAiMetadata(file, "AI-generated video");
    const at = Buffer.from(tagged).indexOf("stco") + 12;
    expect(new DataView(tagged.buffer).getUint32(at)).toBe(16);
  });

  it("returns a broken file unchanged", () => {
    const broken = join(box("ftyp", u32(1)), u32(999, 0x6d6f6f76));
    expect(withAiMetadata(broken, "x")).toBe(broken);
  });
});
