import { describe, expect, it } from "vitest";
import { endCardArgs, finalArgs, joinArgs, pipBox, posterArgs, segmentArgs } from "./filters";

const size = { width: 1080, height: 1920 };
const graphOf = (args: string[]) => args[args.indexOf("-filter_complex") + 1];

describe("segmentArgs", () => {
  it("cuts the presenter to the voice's length and lays cutaways over it", () => {
    const args = segmentArgs({
      presenter: "p.mp4",
      voice: "v.mp3",
      duration: 9.5,
      size,
      cutaways: [
        { file: "b1.mp4", cutaway: { clip: 0, start: 1.2, duration: 2.5, layout: "full" } },
        { file: "b2.mp4", cutaway: { clip: 1, start: 5, duration: 2, layout: "pip" } },
      ],
      out: "part.mp4",
    });
    expect(args.slice(0, 8)).toEqual([
      "-i",
      "p.mp4",
      "-i",
      "v.mp3",
      "-i",
      "b1.mp4",
      "-i",
      "b2.mp4",
    ]);
    const graph = graphOf(args);
    expect(graph).toContain("tpad=stop_mode=clone:stop_duration=9.5,trim=duration=9.5");
    expect(graph).toContain("overlay=x=0:y=0:enable='between(t,1.2,3.7)'");
    const pip = pipBox(size);
    expect(graph).toContain(`overlay=x=${pip.x}:y=${pip.y}:enable='between(t,5,7)'`);
    expect(graph).toContain("atrim=duration=9.5");
    expect(args).toContain("[v2]");
    expect(args.at(-1)).toBe("part.mp4");
  });

  it("keeps the picture-in-picture box inside the frame for every format", () => {
    for (const frame of [size, { width: 1080, height: 1350 }, { width: 1080, height: 1080 }]) {
      const box = pipBox(frame);
      expect(box.x).toBeGreaterThan(0);
      expect(box.x + box.width + box.border * 2).toBeLessThanOrEqual(frame.width);
      expect(box.y + box.height + box.border * 2).toBeLessThanOrEqual(frame.height);
      expect(box.width % 2).toBe(0);
    }
  });
});

describe("endCardArgs", () => {
  it("draws a gradient or solid background, the logo and the text", () => {
    const gradient = endCardArgs({
      size,
      duration: 2.5,
      background: { kind: "gradient", from: "#7c3aed", to: "#06b6d4" },
      logo: "logo.png",
      ass: "end.ass",
      out: "end.mp4",
    });
    expect(gradient[gradient.indexOf("-i") + 1]).toContain(
      "gradients=s=1080x1920:r=30:c0=0x7C3AED:c1=0x06B6D4",
    );
    expect(graphOf(gradient)).toContain("subtitles=end.ass");
    expect(gradient).toContain("logo.png");
    const solid = endCardArgs({
      size,
      duration: 2.5,
      background: { kind: "solid", color: "#0B0B0F" },
      logo: null,
      ass: "end.ass",
      out: "end.mp4",
    });
    expect(solid[solid.indexOf("-i") + 1]).toBe("color=c=0x0B0B0F:s=1080x1920:r=30");
    expect(graphOf(solid)).not.toContain("overlay");
  });
});

describe("finalArgs / posterArgs", () => {
  const base = {
    parts: ["a.mp4", "b.mp4", "c.mp4"],
    size,
    total: 20,
    endCardStart: 17.5,
    ass: "ad.ass",
    metadata: { ai_generated: "true", comment: "AI-generated" },
    out: "out.mp4",
  };

  it("joins the parts, ducks looped music under the voice, adds the logo and AI metadata", () => {
    const args = finalArgs({ ...base, music: "music.mp3", logo: "logo.png" });
    expect(args).toEqual(expect.arrayContaining(["-stream_loop", "-1", "-i", "music.mp3"]));
    const graph = graphOf(args);
    expect(graph).toContain("[0:v][0:a][1:v][1:a][2:v][2:a]concat=n=3:v=1:a=1[cv][ca]");
    expect(graph).toContain("[3:a]aresample");
    expect(graph).toContain("[4:v]scale");
    expect(graph).toContain("enable='lt(t,17.5)'");
    expect(graph).toContain("sidechaincompress");
    expect(graph).toContain("subtitles=ad.ass");
    expect(args).toEqual(
      expect.arrayContaining([
        "-metadata",
        "ai_generated=true",
        "-movflags",
        "+faststart+use_metadata_tags",
      ]),
    );
  });

  it("lays emoji pictures over the video and draws text with the bundled fonts", () => {
    const args = finalArgs({
      ...base,
      music: null,
      logo: null,
      emojis: [{ file: "2728.png", start: 2, end: 3.5, x: 470, y: 900, size: 140 }],
    });
    expect(args).toEqual(
      expect.arrayContaining(["-loop", "1", "-framerate", "30", "-i", "2728.png"]),
    );
    const graph = graphOf(args);
    expect(graph).toContain("subtitles=ad.ass:fontsdir=fonts[sv]");
    expect(graph).toContain("scale=140:140,format=rgba,fade=t=in:st=2:d=0.15:alpha=1");
    expect(graph).toContain("[sv][e0]overlay=x=470:y=900:enable='between(t,2,3.5)'[ev0]");
    expect(graph).toContain("[ev0]null[v]");
  });

  it("works without music or logo", () => {
    const graph = graphOf(finalArgs({ ...base, music: null, logo: null }));
    expect(graph).not.toContain("sidechaincompress");
    expect(graph).not.toContain("overlay");
    expect(graph).toContain("[ca]alimiter");
    expect(posterArgs("out.mp4", 1.2, "p.jpg")).toEqual([
      "-ss",
      "1.2",
      "-i",
      "out.mp4",
      "-frames:v",
      "1",
      "-q:v",
      "3",
      "-update",
      "1",
      "p.jpg",
    ]);
  });
});

describe("joinArgs", () => {
  it("joins a translation's lip-synced pieces into one silent clip of the frame size", () => {
    const args = joinArgs({
      parts: ["hook-presenter-1.mp4", "hook-presenter-2.mp4"],
      size: { width: 1080, height: 1920 },
      out: "hook-presenter.mp4",
    });
    expect(args.slice(0, 4)).toEqual(["-i", "hook-presenter-1.mp4", "-i", "hook-presenter-2.mp4"]);
    const graph = args[args.indexOf("-filter_complex") + 1];
    expect(graph).toContain("[0:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase");
    expect(graph).toMatch(/\[p0\]\[p1\]concat=n=2:v=1:a=0\[v\]$/);
    expect(args).toContain("-an");
    expect(args.at(-1)).toBe("hook-presenter.mp4");
  });
});
