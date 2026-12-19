import type { EmojiOverlay } from "./caption-styles";
import type { EndCardBackground } from "./overlays";
import { safeArea } from "./safe-zones";
import { FPS, type Cutaway } from "./timeline";

// FFmpeg commands of the edit, as argument lists (pure; tested in filters.test.ts). File names
// are relative: FFmpeg runs inside the task's folder (also avoids "C:\..." escaping in filters).
//
//   segmentArgs()  one talking part: presenter picture + voice-over, cut to the voice's length,
//                  cover-cropped to the format, B-roll cutaways laid over it
//   endCardArgs()  the end card: brand colours, logo, CTA button, links, silent audio
//   finalArgs()    joins the parts, logo in the corner, captions + labels, emoji pictures,
//                  music ducked under the voice, AI-generated metadata, H.264 MP4 for phones
//
// Text is drawn with the fonts in FONTS_DIR (copied into the task's folder): the same look on
// every machine. The logo, the PiP box and the labels stay inside the safe zone.
//   posterArgs()   one JPG frame for the thumbnail
//   joinArgs()     a translation's lip-synced presenter pieces → one clip (before segmentArgs)

type Size = { width: number; height: number };

/** Folder (inside the task's folder) with the bundled fonts. */
export const FONTS_DIR = "fonts";
const subtitles = (ass: string) => `subtitles=${ass}:fontsdir=${FONTS_DIR}`;

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);
const n = (value: number) => String(Math.round(value * 1000) / 1000);
const ffColor = (hex: string) => `0x${hex.replace("#", "").toUpperCase()}`;

/** Parts are saved nearly lossless; only the final file is compressed for delivery. */
const PART_ENCODE = [
  "-c:v",
  "libx264",
  "-preset",
  "veryfast",
  "-crf",
  "16",
  "-pix_fmt",
  "yuv420p",
  "-r",
  String(FPS),
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-ar",
  "48000",
  "-ac",
  "2",
];

/** Scale to fill the frame, then crop; `top` = how far down to crop from (0 top, 0.5 centre). */
const cover = ({ width, height }: Size, top = 0.5) =>
  `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}:(iw-ow)/2:(ih-oh)*${top},setsar=1`;

const voiceAudio = (input: number, duration: number) =>
  `[${input}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad,atrim=duration=${n(duration)},asetpts=PTS-STARTPTS[a]`;

/** Picture-in-picture box: top right inside the safe zone (below the label), 3:4, white border. */
export function pipBox(size: Size) {
  const { width, height } = size;
  const safe = safeArea(size);
  const boxHeight = even(Math.min(width * 0.44 * (4 / 3), height * 0.45));
  const boxWidth = even((boxHeight * 3) / 4);
  const border = even(width * 0.008);
  return {
    width: boxWidth,
    height: boxHeight,
    border,
    x: even(safe.right - boxWidth - border * 2),
    y: even(safe.top + width * 0.06),
  };
}

export function segmentArgs(options: {
  presenter: string;
  voice: string;
  duration: number;
  size: Size;
  cutaways?: { file: string; cutaway: Cutaway }[];
  out: string;
}) {
  const { size, duration } = options;
  const cutaways = options.cutaways ?? [];
  const inputs = [
    "-i",
    options.presenter,
    "-i",
    options.voice,
    ...cutaways.flatMap(({ file }) => ["-i", file]),
  ];

  // presenter: faces sit high in the frame, so crop from nearer the top
  const graph = [
    `[0:v]fps=${FPS},${cover(size, 0.3)},tpad=stop_mode=clone:stop_duration=${n(duration)},trim=duration=${n(duration)},setpts=PTS-STARTPTS,format=yuv420p[v0]`,
  ];
  const pip = pipBox(size);
  cutaways.forEach(({ cutaway }, index) => {
    const { start, duration: length, layout } = cutaway;
    const frame =
      layout === "full"
        ? cover(size)
        : `${cover({ width: pip.width, height: pip.height })},pad=iw+${pip.border * 2}:ih+${pip.border * 2}:${pip.border}:${pip.border}:color=white`;
    const [x, y] = layout === "full" ? [0, 0] : [pip.x, pip.y];
    graph.push(
      `[${index + 2}:v]trim=duration=${n(length)},setpts=PTS-STARTPTS,fps=${FPS},${frame},format=yuv420p,setpts=PTS+${n(start)}/TB[c${index}]`,
      `[v${index}][c${index}]overlay=x=${x}:y=${y}:enable='between(t,${n(start)},${n(start + length)})':eof_action=pass[v${index + 1}]`,
    );
  });
  graph.push(voiceAudio(1, duration));

  return [
    ...inputs,
    "-filter_complex",
    graph.join(";"),
    "-map",
    `[v${cutaways.length}]`,
    "-map",
    "[a]",
    "-t",
    n(duration),
    ...PART_ENCODE,
    options.out,
  ];
}

/** Joins lip-synced pieces into one silent presenter clip, each cover-cropped to the frame. */
export function joinArgs(options: { parts: string[]; size: Size; out: string }) {
  const { parts, size } = options;
  const graph = [
    ...parts.map(
      (_, index) =>
        `[${index}:v]fps=${FPS},${cover(size, 0.3)},format=yuv420p,setpts=PTS-STARTPTS[p${index}]`,
    ),
    `${parts.map((_, index) => `[p${index}]`).join("")}concat=n=${parts.length}:v=1:a=0[v]`,
  ];
  return [
    ...parts.flatMap((part) => ["-i", part]),
    "-filter_complex",
    graph.join(";"),
    "-map",
    "[v]",
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "16",
    "-pix_fmt",
    "yuv420p",
    options.out,
  ];
}

export function endCardArgs(options: {
  size: Size;
  duration: number;
  background: EndCardBackground;
  logo: string | null;
  ass: string;
  out: string;
}) {
  const { size, duration, background } = options;
  const { width, height } = size;
  const source =
    background.kind === "solid"
      ? `color=c=${ffColor(background.color)}:s=${width}x${height}:r=${FPS}`
      : // like the app's linear-gradient(160deg, …): top, slightly left → bottom, slightly right
        `gradients=s=${width}x${height}:r=${FPS}:c0=${ffColor(background.from)}:c1=${ffColor(background.to)}:x0=${even(width * 0.36)}:y0=0:x1=${even(width * 0.64)}:y1=${height}:speed=0`;

  const graph = [`[0:v]format=yuv420p[bg0]`];
  let last = "bg0";
  if (options.logo) {
    graph.push(
      `[2:v]scale=w=${even(width * 0.5)}:h=${even(height * 0.16)}:force_original_aspect_ratio=decrease,format=rgba[logo]`,
      `[bg0][logo]overlay=x=(main_w-overlay_w)/2:y=${even(height * 0.38)}-overlay_h/2[bg1]`,
    );
    last = "bg1";
  }
  graph.push(`[${last}]${subtitles(options.ass)},fade=t=in:st=0:d=0.3[v]`);

  return [
    "-f",
    "lavfi",
    "-t",
    n(duration),
    "-i",
    source,
    "-f",
    "lavfi",
    "-t",
    n(duration),
    "-i",
    "anullsrc=r=48000:cl=stereo",
    ...(options.logo ? ["-i", options.logo] : []),
    "-filter_complex",
    graph.join(";"),
    "-map",
    "[v]",
    "-map",
    "1:a",
    "-t",
    n(duration),
    ...PART_ENCODE,
    options.out,
  ];
}

export function finalArgs(options: {
  parts: string[];
  size: Size;
  total: number;
  /** When the end card starts (the corner logo hides then), or null without one. */
  endCardStart: number | null;
  music: string | null;
  logo: string | null;
  ass: string;
  /** Emoji pictures over the video (Emoji caption style), files inside the task's folder. */
  emojis?: EmojiOverlay[];
  metadata: Record<string, string>;
  out: string;
}) {
  const { size, total, parts } = options;
  const emojis = options.emojis ?? [];
  const musicInput = options.music ? parts.length : -1;
  const logoInput = options.logo ? parts.length + (options.music ? 1 : 0) : -1;
  const firstEmoji = parts.length + (options.music ? 1 : 0) + (options.logo ? 1 : 0);
  const inputs = [
    ...parts.flatMap((part) => ["-i", part]),
    ...(options.music ? ["-stream_loop", "-1", "-i", options.music] : []),
    ...(options.logo ? ["-i", options.logo] : []),
    ...emojis.flatMap((emoji) => [
      "-loop",
      "1",
      "-framerate",
      String(FPS),
      "-t",
      n(total),
      "-i",
      emoji.file,
    ]),
  ];

  const joined = parts.map((_, index) => `[${index}:v][${index}:a]`).join("");
  const graph = [`${joined}concat=n=${parts.length}:v=1:a=1[cv][ca]`];
  let video = "cv";
  if (options.logo) {
    const safe = safeArea(size);
    const until = options.endCardStart ?? total + 1;
    graph.push(
      `[${logoInput}:v]scale=w=${even(size.width * 0.2)}:h=${even(size.width * 0.1)}:force_original_aspect_ratio=decrease,format=rgba,colorchannelmixer=aa=0.9[logo]`,
      `[cv][logo]overlay=x=${safe.left}:y=${safe.top}:enable='lt(t,${n(until)})'[lv]`,
    );
    video = "lv";
  }
  graph.push(`[${video}]${subtitles(options.ass)}[sv]`);
  video = "sv";
  // each emoji fades in with its caption line and out at its end
  emojis.forEach((emoji, index) => {
    const out = Math.max(emoji.start, emoji.end - 0.12);
    graph.push(
      `[${firstEmoji + index}:v]scale=${emoji.size}:${emoji.size},format=rgba,fade=t=in:st=${n(emoji.start)}:d=0.15:alpha=1,fade=t=out:st=${n(out)}:d=0.12:alpha=1[e${index}]`,
      `[${video}][e${index}]overlay=x=${emoji.x}:y=${emoji.y}:enable='between(t,${n(emoji.start)},${n(emoji.end)})'[ev${index}]`,
    );
    video = `ev${index}`;
  });
  graph.push(`[${video}]null[v]`);

  if (options.music) {
    // the music dips whenever the voice speaks (sidechain), then fades out at the end
    graph.push(
      `[${musicInput}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=duration=${n(total)},asetpts=PTS-STARTPTS,volume=0.35,afade=t=in:d=0.6,afade=t=out:st=${n(Math.max(0, total - 1.5))}:d=1.5[music]`,
      `[ca]asplit=2[voice][key]`,
      `[music][key]sidechaincompress=threshold=0.015:ratio=10:attack=20:release=400[ducked]`,
      `[voice][ducked]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[a]`,
    );
  } else {
    graph.push(`[ca]alimiter=limit=0.95[a]`);
  }

  return [
    ...inputs,
    "-filter_complex",
    graph.join(";"),
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-t",
    n(total),
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-profile:v",
    "high",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(FPS),
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-movflags",
    "+faststart+use_metadata_tags",
    ...Object.entries(options.metadata).flatMap(([key, value]) => ["-metadata", `${key}=${value}`]),
    options.out,
  ];
}

export function posterArgs(video: string, at: number, out: string) {
  return ["-ss", n(at), "-i", video, "-frames:v", "1", "-q:v", "3", "-update", "1", out];
}
