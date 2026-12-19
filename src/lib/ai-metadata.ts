// Writes an "AI-generated" note INTO files (CLAUDE.md rule 5): a PNG tEXt chunk, a JPEG
// comment, or an MP4 comment (moov/udta/©cmt, what FFmpeg shows as the "comment" tag). Used by
// image studio downloads (server) and the creative editor's PNG export (browser). Pure, no Node
// or browser APIs (tested in ai-metadata.test.ts; MP4 also checked with real FFmpeg).
// WebP and other files are returned unchanged (their R2 metadata still says ai-generated).
// Rendered ads get their tags from the worker's FFmpeg instead.

export const AI_METADATA_KEY = "ai_generated";

const encoder = new TextEncoder();
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

let crcTable: Uint32Array | null = null;

/** CRC-32 (the one PNG chunks use). */
export function crc32(bytes: Uint8Array) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Plain ASCII only (PNG tEXt is Latin-1, JPEG comments have no set encoding). */
const ascii = (text: string) => text.replace(/[^\x20-\x7e]/g, "?");

const isPng = (bytes: Uint8Array) => PNG_SIGNATURE.every((value, index) => bytes[index] === value);
const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function pngTextChunk(keyword: string, text: string) {
  const data = encoder.encode(`${ascii(keyword)}\0${ascii(text)}`);
  const chunk = new Uint8Array(12 + data.byteLength);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.byteLength);
  chunk.set(encoder.encode("tEXt"), 4);
  chunk.set(data, 8);
  view.setUint32(8 + data.byteLength, crc32(chunk.subarray(4, 8 + data.byteLength)));
  return chunk;
}

/** True when the file already carries our note (so it is never added twice). */
function hasNote(bytes: Uint8Array) {
  const marker = encoder.encode(AI_METADATA_KEY);
  const end = Math.min(bytes.byteLength, 256 * 1024) - marker.byteLength;
  outer: for (let i = 0; i <= end; i++) {
    for (let j = 0; j < marker.byteLength; j++) if (bytes[i + j] !== marker[j]) continue outer;
    return true;
  }
  return false;
}

/**
 * The file with an AI-generated note added: PNG → `ai_generated=true` + `Comment` tEXt chunks
 * right after the header chunk; JPEG → one comment segment right after the start marker.
 */
export function withAiMetadata(bytes: Uint8Array, comment: string): Uint8Array {
  if (hasNote(bytes)) return bytes;
  if (isPng(bytes)) {
    // the first chunk is always IHDR: 4 length + 4 type + 13 data + 4 CRC = 25 bytes
    const afterHeader = 8 + 25;
    if (bytes.byteLength < afterHeader) return bytes;
    return concat([
      bytes.subarray(0, afterHeader),
      pngTextChunk(AI_METADATA_KEY, "true"),
      pngTextChunk("Comment", comment),
      bytes.subarray(afterHeader),
    ]);
  }
  if (isMp4(bytes)) return withMp4Note(bytes, `${AI_METADATA_KEY}=true; ${ascii(comment)}`);
  if (isJpeg(bytes)) {
    const text = encoder.encode(`${AI_METADATA_KEY}=true; ${ascii(comment)}`.slice(0, 60000));
    const segment = new Uint8Array(4 + text.byteLength);
    segment[0] = 0xff;
    segment[1] = 0xfe;
    new DataView(segment.buffer).setUint16(2, text.byteLength + 2);
    segment.set(text, 4);
    return concat([bytes.subarray(0, 2), segment, bytes.subarray(2)]);
  }
  return bytes;
}

// ---------------------------------------------------------------------------
// MP4: a comment box in the movie's user data
// ---------------------------------------------------------------------------

const isMp4 = (bytes: Uint8Array) =>
  bytes.byteLength >= 12 && String.fromCharCode(...bytes.subarray(4, 8)) === "ftyp";

type Box = { type: string; start: number; header: number; end: number };

/** The boxes between `from` and `to` (null when the file is broken). */
function boxes(bytes: Uint8Array, from: number, to: number): Box[] | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found: Box[] = [];
  for (let start = from; start < to;) {
    if (start + 8 > to) return null;
    let size = view.getUint32(start);
    let header = 8;
    if (size === 1) {
      if (start + 16 > to) return null;
      size = Number(view.getBigUint64(start + 8));
      header = 16;
    } else if (size === 0) {
      size = to - start; // runs to the end
    }
    if (size < header || start + size > to) return null;
    found.push({
      type: String.fromCharCode(...bytes.subarray(start + 4, start + 8)),
      start,
      header,
      end: start + size,
    });
    start += size;
  }
  return found;
}

/** Boxes holding the sample tables, from the movie down to the chunk offsets. */
const CONTAINERS = new Set(["trak", "mdia", "minf", "stbl"]);

/** Moves every chunk offset (stco / co64) that points at or after `from` by `delta` bytes. */
function shiftChunkOffsets(
  view: DataView,
  bytes: Uint8Array,
  parent: Box,
  from: number,
  delta: number,
) {
  for (const box of boxes(bytes, parent.start + parent.header, parent.end) ?? []) {
    if (CONTAINERS.has(box.type)) shiftChunkOffsets(view, bytes, box, from, delta);
    if (box.type !== "stco" && box.type !== "co64") continue;
    const count = view.getUint32(box.start + box.header + 4);
    const wide = box.type === "co64";
    for (let i = 0; i < count; i++) {
      const at = box.start + box.header + 8 + i * (wide ? 8 : 4);
      if (at + (wide ? 8 : 4) > box.end) break;
      if (wide) {
        const offset = view.getBigUint64(at);
        if (offset >= BigInt(from)) view.setBigUint64(at, offset + BigInt(delta));
      } else {
        const offset = view.getUint32(at);
        if (offset >= from) view.setUint32(at, offset + delta);
      }
    }
  }
}

/** Grows a box's size field by `delta`. */
function growBox(view: DataView, box: Box, delta: number) {
  if (box.header === 16)
    view.setBigUint64(box.start + 8, view.getBigUint64(box.start + 8) + BigInt(delta));
  else view.setUint32(box.start, view.getUint32(box.start) + delta);
}

function withMp4Note(bytes: Uint8Array, comment: string): Uint8Array {
  const top = boxes(bytes, 0, bytes.byteLength);
  const moov = top?.find((box) => box.type === "moov");
  if (!top || !moov) return bytes;
  const children = boxes(bytes, moov.start + moov.header, moov.end);
  if (!children) return bytes;
  const udta = children.find((box) => box.type === "udta");
  if (udta && hasNote(bytes.subarray(udta.start, udta.end))) return bytes;

  // ©cmt: [size][type][text length (2)][language "und" (2)][text]
  const text = encoder.encode(comment.slice(0, 1000));
  const cmt = new Uint8Array(12 + text.byteLength);
  const cmtView = new DataView(cmt.buffer);
  cmtView.setUint32(0, cmt.byteLength);
  cmt.set([0xa9, 0x63, 0x6d, 0x74], 4); // "©cmt"
  cmtView.setUint16(8, text.byteLength);
  cmtView.setUint16(10, 0x55c4); // "und"
  cmt.set(text, 12);

  // into the existing udta, or a new udta at the end of moov
  const insertAt = udta ? udta.end : moov.end;
  let added = cmt;
  if (!udta) {
    added = new Uint8Array(8 + cmt.byteLength);
    new DataView(added.buffer).setUint32(0, added.byteLength);
    added.set(encoder.encode("udta"), 4);
    added.set(cmt, 8);
  }
  const out = concat([bytes.subarray(0, insertAt), added, bytes.subarray(insertAt)]);
  const view = new DataView(out.buffer);
  growBox(view, moov, added.byteLength);
  if (udta) growBox(view, udta, added.byteLength);
  // sample data after the movie box moved: its chunk offsets move with it
  const grownMoov = { ...moov, end: moov.end + added.byteLength };
  shiftChunkOffsets(view, out, grownMoov, moov.end, added.byteLength);
  return out;
}
