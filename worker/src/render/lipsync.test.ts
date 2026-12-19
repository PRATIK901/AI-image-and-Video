import { describe, expect, it } from "vitest";
import { pieceAudioArgs, pieceVideoArgs, planPieces } from "./lipsync";

describe("planPieces", () => {
  it("cuts the voice-over's length into pieces and fits the clip to it", () => {
    expect(planPieces(18, 20, 3)).toEqual({
      total: 18,
      pieces: [
        { start: 0, seconds: 10 },
        { start: 10, seconds: 5 },
        { start: 15, seconds: 3 },
      ],
      fit: "trim",
    });
    expect(planPieces(22, 18, 3).fit).toBe("stretch");
    expect(planPieces(25, 12, 3).fit).toBe("loop");
    // shorter than 2 s: padded to 2 s
    expect(planPieces(1.4, 5, 1)).toMatchObject({ total: 2, pieces: [{ start: 0, seconds: 2 }] });
  });

  it("explains a voice-over too long for its pieces", () => {
    expect(() => planPieces(21, 20, 2)).toThrow(/longer than 2 lip-sync pieces can carry \(20 s\)/);
  });
});

describe("piece commands", () => {
  it("cuts a silent 720p video piece, slowed down or looped when needed", () => {
    const plan = planPieces(22, 18, 3);
    const args = pieceVideoArgs({
      source: "body.mp4",
      clipSeconds: 18,
      plan,
      piece: plan.pieces[1]!,
      out: "body-2.mp4",
    });
    expect(args.slice(0, 2)).toEqual(["-i", "body.mp4"]);
    expect(args[3]).toBe(
      "setpts=PTS*1.222,tpad=stop_mode=clone:stop_duration=1,trim=start=10:duration=10,setpts=PTS-STARTPTS,fps=30,scale=w='if(lte(iw,ih),720,-2)':h='if(lte(iw,ih),-2,720)',setsar=1,format=yuv420p",
    );
    expect(args).toContain("-an");
    expect(args.at(-1)).toBe("body-2.mp4");

    const loop = planPieces(25, 12, 3);
    const looped = pieceVideoArgs({
      source: "body.mp4",
      clipSeconds: 12,
      plan: loop,
      piece: loop.pieces[2]!,
      out: "body-3.mp4",
    });
    expect(looped.slice(0, 4)).toEqual(["-stream_loop", "-1", "-i", "body.mp4"]);
    expect(looped[5]).toMatch(/^tpad=stop_mode=clone:stop_duration=1,trim=start=20:duration=5,/);
  });

  it("cuts the same piece of the voice-over, padded with silence", () => {
    expect(
      pieceAudioArgs({ voice: "voice.mp3", piece: { start: 10, seconds: 5 }, out: "a.m4a" }),
    ).toEqual([
      "-i",
      "voice.mp3",
      "-af",
      "apad,atrim=start=10:duration=5,asetpts=PTS-STARTPTS",
      "-t",
      "5",
      "-ac",
      "1",
      "-ar",
      "44100",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "a.m4a",
    ]);
  });
});
