# worker — the render worker

A separate Node.js + TypeScript service with FFmpeg. It turns **render tasks** (one per ad and
format, created by the app's orchestrator) into finished MP4 ads and uploads them to Cloudflare
R2. It runs on Railway; it is not part of the Next.js app and has its own `package.json`.

## What it does

1. **Polls** `render_tasks` every few seconds and **claims** one with the Postgres function
   `claim_render_task` (service-role key). `FOR UPDATE SKIP LOCKED`: two workers never get the
   same task. It also takes over a task whose worker stopped sending heartbeats (2 minutes).
2. **Heartbeat** every 20 s (`heartbeat_render_task`). If the task was taken over, it stops.
3. **Downloads** the files from R2 by key: hook + body voice-over and presenter clip, B-roll,
   logo(s), music (`music/<mood>.mp3`, optional).
4. **Edits** with FFmpeg (`src/render/`):
   - hook part, then body part with **B-roll cutaways** (full screen, then picture-in-picture),
     then the **end card** (brand colours via `endCardLook()`, logo, CTA button, website,
     Instagram);
   - **captions** burned in, in the ad's style (see "Captions" below), the **logo** in the
     top-left corner, the **trial watermark** when the ad is watermarked, a small
     **"AI-generated"** label — all inside the **safe zone** (clear of the Reels buttons and
     text);
   - **music** looped under the whole ad and **ducked** whenever the voice speaks;
   - **MP4 H.264** (1080x1920 / 1080x1350 / 1080x1080, 30 fps, AAC, fast start) with
     **AI-generated metadata** (`ai_generated=true`, comment, description) + a **poster JPG**.
5. **Uploads** to `workspaces/<id>/renders/<ad id>/ad-9x16-<stamp>.mp4` and
   `poster-9x16-<stamp>.jpg` (new names every render: files are cached as immutable; the
   previous render's files are deleted; R2 metadata `ai-generated: true`), **asks the app's safety
   check** about the poster frame (`POST /api/worker/safety-check`, `src/safety.ts`: blocked →
   the files are deleted and the task fails for good, no retries; the app can't answer → the
   task is tried again), **marks the task
   done** (`finish_render_task`, with the caption lines it drew) — the database then marks the
   ad ready — and **calls the app** `POST /api/worker/callback` (`Authorization: Bearer
WORKER_SECRET`), which saves the poster, length and caption lines on the ad.
6. **Translations** ("Translate this ad" in the app) add two things:
   - a **`lipsync_prep` task** (one per translation): download the original presenter clips
     and the new voice-overs, cut both into the **same 2–10 s pieces** (Kling LipSync only takes
     2–10 s clips; the clip is slowed down a little, or looped, when the new voice-over is
     longer; 720 px on the short side), upload them to
     `renders/<translation id>/lipsync-<stamp>/hook-1.mp4`, `hook-1.m4a`, … plus their list
     `pieces.json` (the task's output) and call the app, which sends each piece to lip-sync;
   - its **render tasks** carry `parts` (the lip-synced pieces): they are **joined** into one
     presenter clip before the edit (`joinArgs`), the rest is the same.
7. **Fails?** The task goes back in the queue for **2 retries** (after 30 s, then 60 s, maybe on
   another worker); after the 3rd failure the ad shows "Needs retry" in the app. Temp files are
   deleted after every task (and leftovers at start). On SIGTERM (redeploy) the current task is
   put back in the queue without counting as a try.

Clear logs, one line per step:

```
2026-12-18T17:08:21.182Z INFO  [worker w1 task 1a2b3c4d] Timeline format=9:16 hook=2.8 body=8.5 cutaways=2 endCard=true total=13.8 music=true
2026-12-18T17:08:32.627Z INFO  [worker w1 task 1a2b3c4d] Body part done took=8.3s
```

## Captions

- **Timing:** the app runs speech-to-text (fal Scribe v2) on each voice-over and puts the heard
  words in the task (`segments.*.words`). The worker matches them to the script's own words
  (`alignWords`: our spelling, the real timing). No transcript (that step failed)? It estimates
  the timing from the voice-over's length. Lines the user edited in the app
  (`captions.cues`) are drawn exactly as given.
- **5 styles** (`src/render/caption-styles.ts`, chosen in the wizard):
  - **Bold pop:** big capitals, word by word, each word popping in.
  - **Minimal:** smaller, cleaner lines that fade in.
  - **Karaoke:** the whole line, with the word being said in the brand's accent colour.
  - **Boxed:** white text on a dark rounded box. The box is measured to fit the text
    (`opentype.js`).
  - **Emoji:** bold lines popping in, with a fitting colour emoji above some of them. The emoji
    is chosen from the words said (`src/render/emoji.ts`, English, Hinglish and Hindi keywords).
- **Fonts** are bundled in `assets/fonts` (all OFL, licences in `assets/fonts/licenses`):
  - Noto Sans and Noto Sans Devanagari (Hindi);
  - the 8 brand-kit caption fonts (Poppins, Montserrat ExtraBold, Anton, Baloo 2, Mukta, Hind,
    Rozha One, Playfair Display);
  - Hindi lines use the brand font when it has Hindi letters, else Noto Sans Devanagari.
  - FFmpeg gets the folder (`fontsdir`), so captions look the same on every computer.
- **Emoji pictures:** `assets/emoji/<code>.png`, from Noto Color Emoji (OFL). FFmpeg's subtitle
  engine can't draw colour emoji, so they are laid over the video. To add one: add a row to
  `emojiRules`, then run `npm run emoji` (draws the pictures with Microsoft Edge in headless
  mode; set `BROWSER_PATH` for another Chromium browser).
- **Safe zones** (`src/render/safe-zones.ts`):
  - 9:16 keeps the top 14%, the bottom 35% and 6% on each side free (the figures Meta gives
    for Reels ads; Meta's page couldn't be opened on 2026-12-18 to check them again).
  - 4:5 and 1:1 keep small margins.

## Files

| File                           | What it is                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `src/index.ts`                 | Start: reads the settings, runs the loop                                              |
| `src/worker.ts`                | The loop: claim, heartbeat, download, render, upload, finish, callback, cleanup       |
| `src/queue.ts`                 | The Supabase queue functions                                                          |
| `src/health.ts`                | `GET /health` on Railway's `PORT`: 200 while the loop runs, 503 when stuck (+ tests)  |
| `src/sync-jobs.ts`             | Calls the app's `/api/cron/sync-jobs` every 5 min when `CRON_SECRET` is set (+ tests) |
| `src/safety.ts`                | Asks the app's output safety check about a render's poster frame (+ tests)            |
| `src/storage.ts`               | R2 download / upload                                                                  |
| `src/ffmpeg.ts`                | Runs FFmpeg / FFprobe (errors show FFmpeg's last lines)                               |
| `src/render/timeline.ts`       | When each part plays, where the cutaways go (+ tests)                                 |
| `src/render/captions.ts`       | Word timing (transcript match or estimate), caption lines, ASS files (+ tests)        |
| `src/render/caption-styles.ts` | The 5 caption styles, fitting lines on screen (+ tests)                               |
| `src/render/emoji.ts`          | Keywords → emoji for the Emoji style                                                  |
| `src/render/fonts.ts`          | The bundled fonts, which one for a text, measuring text                               |
| `src/render/safe-zones.ts`     | Where text and logos may go (Reels safe zone)                                         |
| `src/render/overlays.ts`       | Captions / watermark / AI label (unless `visibleAiLabel` is false) / end card         |
| `src/render/filters.ts`        | The FFmpeg commands (+ tests)                                                         |
| `src/render/render.ts`         | One ad in one format: (joined pieces) → parts → final MP4 → poster                    |
| `src/render/lipsync.ts`        | A translation's pieces: lengths, how the clip fits, cut commands (+ tests)            |
| `src/lipsync-prep.ts`          | The `lipsync_prep` task: download, cut, upload pieces + `pieces.json`                 |
| `src/sample.ts`                | `npm run sample`: a test ad from made-up clips, no keys needed                        |
| `src/assets.ts`                | Where `assets/` is (fonts, emoji pictures; next to `dist/`, also in Docker)           |
| `scripts/make-emoji.ts`        | `npm run emoji`: draws the emoji pictures (only after adding an emoji)                |
| `assets/`                      | Bundled fonts (+ licences) and emoji pictures                                         |
| `build.mjs`                    | Bundles everything into `dist/` with esbuild                                          |
| `Dockerfile`                   | The image Railway builds (Node 22 + FFmpeg + `dist/` + `assets/`)                     |

It reuses app files through the same `@/` and `@config/` shortcuts: `RenderTaskInput` and
`LipsyncPrepInput` (`src/lib/generation-inputs.ts`, the tasks' shapes; render input version 3,
it still reads 2), the piece rules (`src/lib/lipsync.ts`), `endCardLook()` (`src/lib/brand-kit.ts`, same
end card as the brand-kit preview) and `storageKeys` (`src/lib/uploads.ts`).

## Run it on your computer (no Docker)

Needs **Node.js 22+** and **FFmpeg** (`ffmpeg -version` must work; on Windows:
`winget install Gyan.FFmpeg`, then open a new terminal).

```bash
cd worker
npm install
npm test                 # 43 unit tests
npm run typecheck
npm run sample           # test ads in worker/out/: sample-9x16.mp4, -4x5, -1x1 + JPG posters
npm run sample -- --hindi            # the same with Hindi captions
npm run sample -- --style=karaoke    # another caption style (bold-pop, minimal, karaoke, boxed, emoji)
npm run sample -- --all-styles       # all 5 styles, 9:16 only: sample-bold-pop.mp4, …
```

The sample needs no keys. Open the MP4s: colour bars stand in for the presenter, tones for the
voice; you should see captions, the corner logo, a full-screen and a picture-in-picture
cutaway, the trial watermark, the "AI-generated" label and the gradient end card.

**Against the real queue** (needs Supabase + R2 keys):

1. Copy `worker/.env.example` to `worker/.env` and fill it in (same values as the app's
   `.env.local`; `APP_URL=http://localhost:3000`, same `WORKER_SECRET`).
2. Start the app (`npm run dev` in the project folder), then in a second terminal:
   `cd worker && npm run dev`. The log says `Started`, then renders any queued task.
3. Stop with Ctrl+C (the current task goes back in the queue).

The fonts and emoji come from `worker/assets`, so captions look the same here and on Railway.

## Docker (optional, only if you want to try the Railway image locally)

Railway builds the image itself; you never need Docker on your computer. If you do want to try
it: start Docker Desktop, then from the **project folder** (not `worker/`):

```bash
docker build -f worker/Dockerfile -t render-worker .
docker run --rm -v "$PWD/worker/out:/out" -e SAMPLE_OUT_DIR=/out render-worker node dist/sample.cjs
docker run --rm --env-file worker/.env -e APP_URL=http://host.docker.internal:3000 render-worker
```

## Deploy on Railway — step by step

Checked on docs.railway.com on 2026-12-18 and 2026-12-24. "Config as code" files (`railway.json`)
are deprecated (they keep working for old services only until 2027-01-01), so everything below
is set in the Railway dashboard. The full production guide (all services, in order) is in
DOCUMENTATION.md → "Going live (production) — step by step".

1. **Push the code to GitHub** (the worker needs `worker/`, `src/lib/`, `config/` and
   `tsconfig.json` from the repo).
2. On **railway.com**, sign in with GitHub. **New project → Empty project**, then
   **+ Create → Empty Service** (name it `render-worker`).
3. Service → **Settings → Source → Connect Repo**: pick your repository, branch `main`.
   Leave **Root Directory empty** (the Dockerfile copies files from outside `worker/`).
4. Service → **Variables** → add:
   - `RAILWAY_DOCKERFILE_PATH` = `worker/Dockerfile` (Railway then builds with it; the build log
     shows the Dockerfile steps. If it says the file isn't found, try `/worker/Dockerfile`.)
   - `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` = `30` (time to put the current task back before a
     redeploy stops the old worker; the default is 0)
   - everything from `worker/.env.example`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
     `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`,
     `APP_URL` (your Vercel address, e.g. `https://yourapp.vercel.app`), `WORKER_SECRET`
     (the same value as in Vercel), `SENTRY_DSN`, optional `WORKER_ID`.
   - `CRON_SECRET` (the same value as in Vercel) while the site is on Vercel's free plan: the
     worker then calls `/api/cron/sync-jobs` every 5 minutes (`SYNC_JOBS_EVERY_MINUTES`), the
     job check the free plan can only run once a day. Leave it out once Vercel runs it every 5
     minutes (Pro plan).
5. **Settings → Networking:** don't generate a public domain (the worker only calls out).
   **Settings → Deploy:** **Healthcheck Path** = `/health` (the worker answers it on Railway's
   `PORT`: 200 while its loop runs, 503 if it is stuck for 2 minutes; Railway checks it at each
   deploy and keeps checking afterwards). **Restart policy:** On Failure. **Replicas:** 1.
   **Watch Paths** (so app-only changes don't redeploy it): `/worker/**`, `/src/lib/**`,
   `/config/**`, `/tsconfig.json`.
6. Click **Deploy** (review the staged changes first). **Deployments → View logs** should show
   `Health check ready port=…`, `Job check timer started every=5min` and `Started poll=5000ms`.
   When the queue has work: `Claimed … Done took=…`. If the deploy waits for the health check
   and fails while the log has no `Health check ready` line, add the variable `PORT` = `8080`.
7. **More speed:** raise the number of replicas in the service settings; each replica takes its
   own tasks (claims never collide). A 30 s ad takes about a minute per format on 2 vCPUs.
8. **Price** (railway.com/pricing, 2026-12-24): Hobby plan $5 a month, including $5 of usage;
   more usage is billed per second. Set a usage limit (workspace → **Usage**) so a stuck loop
   can't run up a bill.

## Settings

See `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security: keep it only in
`worker/.env` (never committed) and Railway's variables.
