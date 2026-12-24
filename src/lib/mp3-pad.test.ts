import { describe, expect, it } from "vitest";
import { mp3Frames, mp3Seconds, padMp3 } from "./mp3-pad";

// Hand-made MP3s: real frame headers with filler data. (Checked with real FFmpeg too: padded
// files decode without errors at the new length, the speech unchanged, the tail silent.)

// MPEG-1 Layer III, 128 kbps, 32 kHz, mono, no CRC: 576 bytes per frame, 1152 samples (36 ms)
const MPEG1 = [0xff, 0xfb, 0x98, 0xc4];
// MPEG-2 Layer III, 64 kbps, 24 kHz, mono: 192 bytes per frame, 576 samples (24 ms)
const MPEG2 = [0xff, 0xf3, 0x84, 0xc4];

function frame(header: number[], length: number, fill = 0x55, tag?: string) {
  const bytes = new Uint8Array(length).fill(fill);
  bytes.set(header);
  if (tag)
    bytes.set(
      [...tag].map((char) => char.charCodeAt(0)),
      4 + 17,
    ); // mono side info
  return bytes;
}

const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) out.set(part, (at += part.length) - part.length);
  return out;
};

const repeat = (part: Uint8Array, count: number) =>
  join(...Array.from({ length: count }, () => part));

// 3 seconds = 84 frames of 36 ms (3.024 s)
const speech = repeat(frame(MPEG1, 576), 84);

describe("mp3Seconds", () => {
  it("measures from the frames", () => {
    expect(mp3Seconds(speech)).toBeCloseTo(3.024, 3);
    expect(mp3Seconds(repeat(frame(MPEG2, 192), 100))).toBeCloseTo(2.4, 3);
  });

  it("skips an ID3 tag and the Xing / Info frame (which only stores the length)", () => {
    const id3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 20, ...new Array(20).fill(0)]);
    const info = frame(MPEG1, 576, 0, "Info");
    const parsed = mp3Frames(join(id3, info, speech))!;
    expect(parsed.frames).toHaveLength(84);
    expect(parsed.seconds).toBeCloseTo(3.024, 3);
  });

  it("says null for anything that isn't an MP3", () => {
    expect(mp3Seconds(new TextEncoder().encode("RIFF....WAVEfmt "))).toBeNull();
    expect(mp3Seconds(new Uint8Array(0))).toBeNull();
  });
});

describe("padMp3", () => {
  it("adds silent frames up to the minimum, keeping every original byte", () => {
    const result = padMp3(speech, 5.5)!;
    expect(result.unchanged).toBe(false);
    expect(result.seconds).toBeGreaterThanOrEqual(5.5);
    expect(result.seconds).toBeLessThan(5.55);
    expect(mp3Seconds(result.bytes)).toBeCloseTo(result.seconds, 3);
    expect(result.bytes.subarray(0, speech.length)).toEqual(speech);

    // the added frames: the same stream header (no CRC, no padding), all-zero data = silence
    const added = result.bytes.subarray(speech.length, speech.length + 576);
    expect([...added.subarray(0, 4)]).toEqual(MPEG1);
    expect(added.subarray(4).every((byte) => byte === 0)).toBe(true);
  });

  it("drops the old length (info frame) and tags, so the new length is read", () => {
    const tagged = join(frame(MPEG1, 576, 0, "Xing"), speech, new TextEncoder().encode("TAG"));
    const result = padMp3(tagged, 5)!;
    expect(mp3Frames(result.bytes)!.frames[0]!.offset).toBe(0);
    expect(result.bytes.subarray(0, speech.length)).toEqual(speech);
    expect(mp3Seconds(result.bytes)).toBeGreaterThanOrEqual(5);
  });

  it("works for MPEG-2 (24 kHz) files too", () => {
    const result = padMp3(repeat(frame(MPEG2, 192), 50), 5)!;
    expect(result.seconds).toBeGreaterThanOrEqual(5);
    expect(result.bytes.length % 192).toBe(0);
  });

  it("leaves long enough files alone and refuses non-MP3s", () => {
    const long = repeat(frame(MPEG1, 576), 200); // 7.2 s
    expect(padMp3(long, 5)).toEqual({
      bytes: long,
      seconds: expect.closeTo(7.2, 3),
      unchanged: true,
    });
    expect(padMp3(new Uint8Array(100), 5)).toBeNull();
  });
});
