import { describe, expect, it } from "vitest";
import {
  billedLipsyncSeconds,
  lipsyncPieceCount,
  maxLipsyncSeconds,
  splitLipsyncPieces,
} from "./lipsync";

const sum = (pieces: number[]) => Math.round(pieces.reduce((a, b) => a + b, 0) * 1000) / 1000;

describe("lip-sync pieces", () => {
  it("plans enough pieces for a voice-over 40% longer than estimated", () => {
    expect(lipsyncPieceCount(4)).toBe(1);
    expect(lipsyncPieceCount(7)).toBe(1);
    expect(lipsyncPieceCount(8)).toBe(2);
    expect(lipsyncPieceCount(18)).toBe(3);
    expect(lipsyncPieceCount(0)).toBe(1);
    expect(maxLipsyncSeconds(3)).toBe(30);
  });

  it("cuts into 2–10 s pieces that add up, with as many whole 5 s as possible", () => {
    expect(splitLipsyncPieces(18, 3)).toEqual([10, 5, 3]);
    expect(splitLipsyncPieces(22, 3)).toEqual([10, 10, 2]);
    expect(splitLipsyncPieces(21.5, 3)).toEqual([10, 5, 6.5]);
    expect(splitLipsyncPieces(4.2, 1)).toEqual([4.2]);
    expect(splitLipsyncPieces(30, 3)).toEqual([10, 10, 10]);
    for (const [seconds, count] of [
      [6, 3],
      [12.34, 2],
      [19.99, 2],
      [27.1, 4],
    ] as const) {
      const pieces = splitLipsyncPieces(seconds, count)!;
      expect(pieces).toHaveLength(count);
      expect(sum(pieces)).toBe(seconds);
      expect(pieces.every((piece) => piece >= 2 && piece <= 10)).toBe(true);
    }
  });

  it("pads a very short voice-over to 2 s a piece, and refuses one that is too long", () => {
    expect(splitLipsyncPieces(1.2, 1)).toEqual([2]);
    expect(splitLipsyncPieces(3, 2)).toEqual([2, 2]);
    expect(splitLipsyncPieces(20.5, 2)).toBeNull();
    expect(splitLipsyncPieces(5, 0)).toBeNull();
  });

  it("counts what fal bills (each piece rounded up to 5 s)", () => {
    expect(billedLipsyncSeconds([10, 5, 3])).toBe(20);
    expect(billedLipsyncSeconds([7.3, 7.3, 7.4])).toBe(30);
    expect(billedLipsyncSeconds([2])).toBe(5);
  });
});
