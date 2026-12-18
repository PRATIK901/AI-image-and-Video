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
   - **captions** burned in (word times estimated from the voice length — MiniMax gives no
     timestamps; caption styles come next), **logo** in the top-left corner, **trial
     watermark** when the ad is watermarked, a small **"AI-generated"** label;
   - **music** looped under the whole ad and **ducked** whenever the voice speaks;
   - **MP4 H.264** (1080x1920 / 1080x1350 / 1080x1080, 30 fps, AAC, fast start) with
     **AI-generated metadata** (`ai_generated=true`, comment, description) + a **poster JPG**.
5. **Uploads** to `workspaces/<id>/renders/<ad id>/ad-9x16.mp4` and `poster-9x16.jpg`
   (R2 metadata `ai-generated: true`), **marks the task done** (`finish_render_task`) — the
   database then marks the ad ready — and **calls the app** `POST /api/worker/callback`
   (`Authorization: Bearer WORKER_SECRET`), which saves the poster and length on the ad.
6. **Fails?** The task goes back in the queue for **2 retries** (after 30 s, then 60 s, maybe on
   another worker); after the 3rd failure the ad shows "Needs retry" in the app. Temp files are
   deleted after every task (and leftovers at start). On SIGTERM (redeploy) the current task is
   put back in the queue without counting as a try.

Clear logs, one line per step:

```
2026-12-18T17:08:21.182Z INFO  [worker w1 task 1a2b3c4d] Timeline format=9:16 hook=2.8 body=8.5 cutaways=2 endCard=true total=13.8 music=true
2026-12-18T17:08:32.627Z INFO  [worker w1 task 1a2b3c4d] Body part done took=8.3s
```

## Files

| File                     | What it is                                                                      |
| ------------------------ | ------------------------------------------------------------------------------- |
| `src/index.ts`           | Start: reads the settings, runs the loop                                        |
| `src/worker.ts`          | The loop: claim, heartbeat, download, render, upload, finish, callback, cleanup |
| `src/queue.ts`           | The Supabase queue functions                                                    |
| `src/storage.ts`         | R2 download / upload                                                            |
| `src/ffmpeg.ts`          | Runs FFmpeg / FFprobe (errors show FFmpeg's last lines)                         |
| `src/render/timeline.ts` | When each part plays, where the cutaways go (+ tests)                           |
| `src/render/captions.ts` | Word timing estimate, caption lines, ASS subtitle files (+ tests)               |
| `src/render/overlays.ts` | Captions / watermark / AI label layer, end card layer, which logo (+ tests)     |
| `src/render/filters.ts`  | The FFmpeg commands (+ tests)                                                   |
| `src/render/render.ts`   | One ad in one format: parts → final MP4 → poster                                |
| `src/sample.ts`          | `npm run sample`: a test ad from made-up clips, no keys needed                  |
| `build.mjs`              | Bundles everything into `dist/` with esbuild                                    |
| `Dockerfile`             | The image Railway builds (Node 22 + FFmpeg + Noto fonts incl. Devanagari)       |

It reuses app files through the same `@/` and `@config/` shortcuts: `RenderTaskInput`
(`src/lib/generation-inputs.ts`, the task's shape), `endCardLook()` (`src/lib/brand-kit.ts`, same
end card as the brand-kit preview) and `storageKeys` (`src/lib/uploads.ts`).

## Run it on your computer (no Docker)

Needs **Node.js 22+** and **FFmpeg** (`ffmpeg -version` must work; on Windows:
`winget install Gyan.FFmpeg`, then open a new terminal).

```bash
cd worker
npm install
npm test                 # 19 unit tests
npm run typecheck
npm run sample           # test ads in worker/out/: sample-9x16.mp4, -4x5, -1x1 + JPG posters
npm run sample -- --hindi    # the same with Hindi captions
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

On Windows, Latin captions use a system font if Noto Sans isn't installed. The Docker image
(Railway) has Noto Sans + Noto Sans Devanagari.

## Docker (optional, only if you want to try the Railway image locally)

Railway builds the image itself; you never need Docker on your computer. If you do want to try
it: start Docker Desktop, then from the **project folder** (not `worker/`):

```bash
docker build -f worker/Dockerfile -t render-worker .
docker run --rm -v "$PWD/worker/out:/out" -e SAMPLE_OUT_DIR=/out render-worker node dist/sample.cjs
docker run --rm --env-file worker/.env -e APP_URL=http://host.docker.internal:3000 render-worker
```

## Deploy on Railway — step by step

Checked on docs.railway.com on 2026-12-18. "Config as code" files (`railway.json`) can't be used by
new services any more, so everything below is set in the Railway dashboard.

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
     (the same value as in Vercel), optional `WORKER_ID`.
5. **Settings → Networking:** don't generate a domain (the worker only calls out; it needs no
   public address). **Restart policy:** On failure. **Watch paths** (optional, so app-only
   changes don't redeploy it): `worker/**`, `src/lib/**`, `config/**`.
6. Click **Deploy** (review the staged changes first). **Deployments → View logs** should show
   `Started poll=5000ms`. When the queue has work: `Claimed … Done took=…`.
7. **More speed:** raise the number of replicas in the service settings; each replica takes its
   own tasks (claims never collide). A 30 s ad takes about a minute per format on 2 vCPUs.
8. Check Railway's pricing page for the plan and usage costs before going live (not checked here).

## Settings

See `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security: keep it only in
`worker/.env` (never committed) and Railway's variables.
