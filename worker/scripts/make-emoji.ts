// Draws the emoji pictures of the "Emoji" caption style (src/render/emoji.ts) into
// assets/emoji/<code>.png, 160x160 with a see-through background. Run after adding an emoji:
//   npm run emoji
// Uses Noto Color Emoji (Google Fonts, OFL; downloaded once to the temp folder) drawn by a
// headless Chromium browser (Microsoft Edge on Windows; set BROWSER_PATH for another one).
// FFmpeg's subtitle engine can't draw colour emoji, so the worker lays these pictures over the
// video instead. The pictures are committed: the worker never runs this script.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { emojiFile, emojiRules } from "../src/render/emoji.ts";

const FONT_URL =
  "https://raw.githubusercontent.com/google/fonts/main/ofl/notocoloremoji/NotoColorEmoji-Regular.ttf";
const SIZE = 160;
const browser =
  process.env.BROWSER_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const outDir = resolve(import.meta.dirname, "../assets/emoji");
const work = join(tmpdir(), "make-emoji");
mkdirSync(work, { recursive: true });
mkdirSync(outDir, { recursive: true });

const font = join(work, "NotoColorEmoji.ttf");
if (!existsSync(font)) {
  console.log("Downloading Noto Color Emoji…");
  const response = await fetch(FONT_URL);
  if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
  writeFileSync(font, Buffer.from(await response.arrayBuffer()));
}

for (const { emoji } of emojiRules) {
  const page = join(work, "emoji.html");
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: E; src: url("${pathToFileURL(font).href}"); }
html, body { margin: 0; background: transparent; }
div { width: ${SIZE}px; height: ${SIZE}px; display: grid; place-items: center;
      font: ${Math.round(SIZE * 0.8)}px/1 E; }
</style><div>${emoji}</div>`,
    "utf8",
  );
  const out = join(outDir, emojiFile(emoji));
  execFileSync(browser, [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    "--default-background-color=00000000",
    `--window-size=${SIZE},${SIZE}`,
    `--screenshot=${out}`,
    pathToFileURL(page).href,
  ]);
  console.log(`${emoji}  ${emojiFile(emoji)}`);
}
console.log(`Done: ${emojiRules.length} pictures in ${outDir}`);
