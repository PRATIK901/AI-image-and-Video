// Makes an MP3 at least N seconds long by adding silent frames at its end, without decoding
// or re-encoding the speech. Needed because the Standard presenter model (H3 Max Lip Sync)
// refuses audio shorter than 5 seconds, and a hook is often shorter. The render worker cuts
// each presenter clip to the length of the original voice-over, so the silence never shows.
//
// How: an MP3 is a row of independent frames (a 4-byte header + data). A frame whose side
// information is all zeros decodes as silence, so we copy the first real frame's header (same
// MPEG version, sample rate, bitrate, channels), zero the rest, and append as many as needed.
// The "Xing" / "Info" / "VBRI" frame (a silent frame that stores the old length) is dropped, so
// players and fal measure the new length; ID3 tags are dropped too. Pure (tested in
// mp3-pad.test.ts; checked with real FFmpeg, see DOCUMENTATION.md).

const BITRATES_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const BITRATES_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG-1
  2: [22050, 24000, 16000], // MPEG-2
  0: [11025, 12000, 8000], // MPEG-2.5
};

type Frame = {
  offset: number;
  length: number;
  sampleRate: number;
  samplesPerFrame: number;
  mpeg1: boolean;
  mono: boolean;
};

/** The MPEG Layer III frame starting at `offset`, or null if there is none. */
function frameAt(bytes: Uint8Array, offset: number): Frame | null {
  if (offset + 4 > bytes.length) return null;
  const [b0, b1, b2, b3] = [
    bytes[offset]!,
    bytes[offset + 1]!,
    bytes[offset + 2]!,
    bytes[offset + 3]!,
  ];
  if (b0 !== 0xff || (b1 & 0xe0) !== 0xe0) return null;
  const version = (b1 >> 3) & 3; // 0 = 2.5, 1 = reserved, 2 = 2, 3 = 1
  const layer = (b1 >> 1) & 3; // 1 = Layer III
  const bitrateIndex = b2 >> 4;
  const rateIndex = (b2 >> 2) & 3;
  if (
    version === 1 ||
    layer !== 1 ||
    bitrateIndex === 0 ||
    bitrateIndex === 15 ||
    rateIndex === 3
  ) {
    return null;
  }
  const mpeg1 = version === 3;
  const kbps = (mpeg1 ? BITRATES_V1 : BITRATES_V2)[bitrateIndex]!;
  const sampleRate = SAMPLE_RATES[version]![rateIndex]!;
  const samplesPerFrame = mpeg1 ? 1152 : 576;
  const padding = (b2 >> 1) & 1;
  const length = Math.floor((samplesPerFrame / 8) * ((kbps * 1000) / sampleRate)) + padding;
  return { offset, length, sampleRate, samplesPerFrame, mpeg1, mono: b3 >> 6 === 3 };
}

/** Where the audio starts: after an ID3v2 tag, if there is one. */
function audioStart(bytes: Uint8Array): number {
  const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33; // "ID3"
  if (!id3 || bytes.length < 10) return 0;
  const size =
    ((bytes[6]! & 0x7f) << 21) |
    ((bytes[7]! & 0x7f) << 14) |
    ((bytes[8]! & 0x7f) << 7) |
    (bytes[9]! & 0x7f);
  const footer = (bytes[5]! & 0x10) !== 0 ? 10 : 0;
  return 10 + size + footer;
}

/** True for the Xing / Info / VBRI frame that only stores the file's length. */
function isInfoFrame(bytes: Uint8Array, frame: Frame): boolean {
  const sideInfo = frame.mpeg1 ? (frame.mono ? 17 : 32) : frame.mono ? 9 : 17;
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  const xing = tag(frame.offset + 4 + sideInfo);
  return xing === "Xing" || xing === "Info" || tag(frame.offset + 36) === "VBRI";
}

/** The audio frames of an MP3 (no tags, no info frame), or null if it isn't an MP3. */
export function mp3Frames(bytes: Uint8Array) {
  let offset = audioStart(bytes);
  // allow a little junk before the first frame
  let first: Frame | null = null;
  for (const limit = Math.min(bytes.length, offset + 4096); offset < limit; offset += 1) {
    first = frameAt(bytes, offset);
    if (first && frameAt(bytes, offset + first.length)) break;
    first = null;
  }
  if (!first) return null;

  const frames: Frame[] = [];
  for (
    let frame: Frame | null = first;
    frame;
    frame = frameAt(bytes, frame.offset + frame.length)
  ) {
    if (frame.offset + frame.length > bytes.length) break;
    if (frames.length > 0 || !isInfoFrame(bytes, frame)) frames.push(frame);
  }
  if (frames.length === 0) return null;
  const seconds = (frames.length * first.samplesPerFrame) / first.sampleRate;
  return { frames, first, seconds };
}

/** How long an MP3 is (from its frames), or null if it isn't an MP3. */
export function mp3Seconds(bytes: Uint8Array): number | null {
  return mp3Frames(bytes)?.seconds ?? null;
}

/**
 * The MP3 made at least `minSeconds` long with silence at the end. Returns `unchanged: true`
 * (and the original bytes) when it is already long enough, and null when it isn't an MP3.
 */
export function padMp3(
  bytes: Uint8Array,
  minSeconds: number,
): { bytes: Uint8Array; seconds: number; unchanged: boolean } | null {
  const parsed = mp3Frames(bytes);
  if (!parsed) return null;
  const { frames, first, seconds } = parsed;
  if (seconds >= minSeconds) return { bytes, seconds, unchanged: true };

  // a silent frame: the first frame's header without CRC and padding, then zeros
  const header = bytes.slice(first.offset, first.offset + 4);
  header[1] = header[1]! | 0x01; // no CRC
  header[2] = header[2]! & ~0x02; // no padding byte
  const silentLength = frameAt(header, 0)!.length;
  const silent = new Uint8Array(silentLength);
  silent.set(header);
  const extra = Math.ceil(((minSeconds - seconds) * first.sampleRate) / first.samplesPerFrame);

  const audioBytes = frames.reduce((sum, frame) => sum + frame.length, 0);
  const out = new Uint8Array(audioBytes + extra * silentLength);
  let at = 0;
  for (const frame of frames) {
    out.set(bytes.subarray(frame.offset, frame.offset + frame.length), at);
    at += frame.length;
  }
  for (let index = 0; index < extra; index += 1, at += silentLength) out.set(silent, at);
  return {
    bytes: out,
    seconds: ((frames.length + extra) * first.samplesPerFrame) / first.sampleRate,
    unchanged: false,
  };
}
