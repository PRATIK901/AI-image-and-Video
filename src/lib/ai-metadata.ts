// Writes an "AI-generated" note INTO image files (CLAUDE.md rule 5): a PNG tEXt chunk or a
// JPEG comment. Used by image downloads (server) and the creative editor's PNG export
// (browser). Pure, no Node or browser APIs (tested in ai-metadata.test.ts).
// WebP and other files are returned unchanged (their R2 metadata still says ai-generated).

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
