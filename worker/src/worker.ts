import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { storageKeys } from "@/lib/uploads";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import { ASSETS_DIR } from "./assets";
import type { WorkerEnv } from "./env";
import { prepareLipsync, readPrepInput } from "./lipsync-prep";
import { createLogger, megabytes, seconds, type Logger } from "./log";
import { createQueue, type RenderTask } from "./queue";
import { createMeasure } from "./render/fonts";
import { pickLogos } from "./render/overlays";
import { renderAd, type LocalFiles } from "./render/render";
import { checkPoster, SafetyBlockedError } from "./safety";
import { reportError } from "./monitoring";
import { createStorage } from "./storage";

// The worker loop: claim a task → heartbeat every 20 s while working → download its files →
// render → upload MP4 + poster → mark it done → tell the app (callback). A translation's
// 'lipsync_prep' task instead cuts its clips into pieces for lip-sync (lipsync-prep.ts). One task at a time; run
// more workers (replicas) for more speed: a task is never given to two of them.
// A failed attempt goes back to the queue for up to 2 retries (the database decides).
// SIGTERM (redeploy): the current task is stopped and put back in the queue.
// Every render gets new file names (a re-render after a caption edit must not be served from a
// cache), and the files of the previous render are deleted once the new ones are saved.

const HEARTBEAT_MS = 20_000;
const TEMP_PREFIX = "render-task-";

/** `alive` is called every round of the loop and every 20 s while a task runs (health check). */
export async function runWorker(env: WorkerEnv, alive: () => void = () => {}) {
  const log = createLogger(`worker ${env.WORKER_ID}`);
  const queue = createQueue(env);
  const storage = createStorage(env);
  const tools = { ffmpeg: env.FFMPEG_PATH, ffprobe: env.FFPROBE_PATH };
  const measure = createMeasure(path.join(ASSETS_DIR, "fonts"));

  let stopping = false;
  let current: AbortController | null = null;
  let wake: (() => void) | null = null;
  const stop = (signal: string) => {
    if (stopping) return;
    stopping = true;
    log.info(`${signal}: stopping after cleaning up`);
    current?.abort(new Error("shutdown"));
    wake?.();
  };
  process.on("SIGTERM", () => stop("SIGTERM"));
  process.on("SIGINT", () => stop("SIGINT"));

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, ms);
      wake = () => {
        clearTimeout(timer);
        resolve();
      };
    });

  await removeOldTempDirs(env.TEMP_DIR, log);
  log.info("Started", { poll: `${env.POLL_INTERVAL_MS}ms`, app: env.APP_URL });

  while (!stopping) {
    alive();
    let task: RenderTask | null;
    try {
      task = await queue.claim();
    } catch (error) {
      log.error(message(error));
      reportError(error, { stage: "claim" });
      await sleep(env.POLL_INTERVAL_MS * 3);
      continue;
    }
    if (!task) {
      await sleep(env.POLL_INTERVAL_MS);
      continue;
    }
    current = new AbortController();
    await handleTask(task, current);
    current = null;
  }
  log.info("Stopped");

  async function handleTask(task: RenderTask, controller: AbortController) {
    const taskLog = log.child(`task ${task.id.slice(0, 8)}`);
    const started = Date.now();
    taskLog.info("Claimed", {
      kind: task.kind,
      format: task.format,
      attempt: task.attempts,
      variant: task.ad_variant_id,
    });

    // heartbeat: if the task was given to someone else, stop
    const beat = setInterval(() => {
      alive();
      queue
        .heartbeat(task.id)
        .then((mine) => {
          if (!mine) {
            taskLog.warn("The task was taken over by another worker: stopping");
            controller.abort(new Error("lost"));
          }
        })
        .catch((error) => taskLog.warn(`Heartbeat failed: ${message(error)}`));
    }, HEARTBEAT_MS);

    const dir = await mkdtemp(path.join(env.TEMP_DIR, TEMP_PREFIX));
    try {
      if (task.kind === "lipsync_prep") {
        const prep = await prepareLipsync({
          task,
          input: readPrepInput(task),
          dir,
          tools,
          storage,
          log: taskLog,
          signal: controller.signal,
        });
        const saved = await queue.succeedPrep(task.id, {
          outputKey: prep.manifestKey,
          seconds: prep.seconds,
        });
        if (!saved?.changed) {
          taskLog.warn("Finished, but the task was no longer ours: result not saved");
          return;
        }
        taskLog.info("Done: pieces ready for lip-sync", { took: seconds(started) });
        await callback(task.id, taskLog);
        return;
      }
      const input = readInput(task);
      const files = await download(input, dir, controller.signal, taskLog);
      const result = await renderAd({
        input,
        files,
        dir,
        tools,
        log: taskLog,
        assetsDir: ASSETS_DIR,
        measure,
        signal: controller.signal,
      });

      // e.g. ad-9x16-mbx3k2.mp4: new names every time (files are cached as immutable)
      const name = `${task.format.replace(":", "x")}-${Date.now().toString(36)}`;
      const outputKey = storageKeys.render(task.workspace_id, task.ad_variant_id, `ad-${name}.mp4`);
      const posterKey = storageKeys.render(
        task.workspace_id,
        task.ad_variant_id,
        `poster-${name}.jpg`,
      );
      const size = await storage.upload(outputKey, path.join(dir, result.video), "video/mp4");
      await storage.upload(posterKey, path.join(dir, result.poster), "image/jpeg");
      // nothing is saved before the app's output safety check of the poster frame
      if (!(await checkPoster(env, task.id, posterKey))) {
        await storage.remove([outputKey, posterKey]).catch(() => {});
        throw new SafetyBlockedError();
      }
      const saved = await queue.succeed(task.id, {
        outputKey,
        posterKey,
        seconds: result.seconds,
        cues: result.cues,
      });
      if (!saved?.changed) {
        taskLog.warn("Finished, but the task was no longer ours: result not saved");
        await storage.remove([outputKey, posterKey]).catch(() => {});
        return;
      }
      // the previous render of this task (before a caption edit): no longer used
      const old = [task.output_key, task.poster_key].filter(
        (key): key is string => Boolean(key) && key !== outputKey && key !== posterKey,
      );
      if (old.length > 0) {
        await storage
          .remove(old)
          .catch((error) => taskLog.warn(`Couldn't delete the old files: ${message(error)}`));
      }
      taskLog.info("Done", {
        took: seconds(started),
        seconds: result.seconds.toFixed(1),
        size: megabytes(size),
      });
      await callback(task.id, taskLog);
    } catch (error) {
      const reason =
        controller.signal.reason instanceof Error ? controller.signal.reason.message : null;
      if (reason === "shutdown") {
        await queue.release(task.id).catch((cause) => taskLog.error(message(cause)));
        taskLog.info("Put back in the queue (shutting down)");
        return;
      }
      if (reason === "lost") return;
      taskLog.error(`Failed: ${message(error)}`);
      // a blocked poster is the safety check doing its job, not a bug
      if (!(error instanceof SafetyBlockedError)) {
        reportError(error, {
          stage: "task",
          taskId: task.id,
          kind: task.kind,
          format: task.format,
        });
      }
      try {
        const outcome = await queue.fail(
          task.id,
          message(error),
          error instanceof SafetyBlockedError,
        );
        if (outcome?.will_retry) taskLog.info("Will retry (back in the queue)");
        else if (outcome?.changed) {
          taskLog.warn('Out of retries: the ad shows "Needs retry"');
          await callback(task.id, taskLog);
        }
      } catch (cause) {
        // the heartbeat stops, so the task is retried by any worker after ~2 minutes
        taskLog.error(message(cause));
        reportError(cause, { stage: "fail-task", taskId: task.id });
      }
    } finally {
      clearInterval(beat);
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }

  /** Every file the edit needs, saved in the task's folder. */
  async function download(
    input: RenderTaskInput,
    dir: string,
    signal: AbortSignal,
    taskLog: Logger,
  ) {
    const started = Date.now();
    let bytes = 0;
    const get = async (key: string, name: string, optional = false) => {
      const file = `${name}${path.extname(key) || ""}`;
      const size = await storage.download(key, path.join(dir, file), signal);
      if (size === null) {
        if (optional) return null;
        throw new Error(`Missing file in storage: ${key}`);
      }
      bytes += size;
      return file;
    };
    const logos = pickLogos(input);
    // the presenter clip, or a translation's lip-synced pieces (joined when rendering)
    const presenter = (segment: RenderTaskInput["segments"]["hook"], name: string) =>
      segment.parts?.length
        ? Promise.all(segment.parts.map((part, index) => get(part.key, `${name}-${index + 1}`)))
        : get(segment.presenter.key, name).then((file) => [file]);
    const [hookPresenter, bodyPresenter] = await Promise.all([
      presenter(input.segments.hook, "hook-presenter"),
      presenter(input.segments.body, "body-presenter"),
    ]);
    const [hookVoice, bodyVoice, cornerLogo, endCardLogo, music, ...broll] = await Promise.all([
      get(input.segments.hook.voice.key, "hook-voice"),
      get(input.segments.body.voice.key, "body-voice"),
      logos.corner ? get(logos.corner, "logo-corner", true) : null,
      logos.endCard ? get(logos.endCard, "logo-end", true) : null,
      input.music === "none" ? null : get(storageKeys.music(input.music), "music", true),
      ...input.broll.map((clip, index) => get(clip.key, `broll-${index + 1}`)),
    ]);
    if (input.music !== "none" && !music) {
      taskLog.warn(
        `No music file for "${input.music}" (upload ${storageKeys.music(input.music)} to R2): no music`,
      );
    }
    taskLog.info("Downloaded files", { took: seconds(started), size: megabytes(bytes) });
    const files: LocalFiles = {
      hookVoice: hookVoice!,
      hookPresenter: hookPresenter as string[],
      bodyVoice: bodyVoice!,
      bodyPresenter: bodyPresenter as string[],
      broll: broll as string[],
      cornerLogo,
      endCardLogo,
      music,
    };
    return files;
  }

  /** Tells the app a task ended (it saves the poster and length on the ad). A few tries. */
  async function callback(taskId: string, taskLog: Logger) {
    const url = new URL("/api/worker/callback", env.APP_URL);
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            authorization: `Bearer ${env.WORKER_SECRET}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ taskId }),
          signal: AbortSignal.timeout(15_000),
        });
        if (response.ok) return;
        if (response.status < 500) {
          taskLog.warn(`Callback refused (${response.status}): check APP_URL and WORKER_SECRET`);
          return;
        }
        throw new Error(`HTTP ${response.status}`);
      } catch (error) {
        if (attempt === 3)
          taskLog.warn(`Callback failed: ${message(error)} (the ad is saved anyway)`);
        else await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
      }
    }
  }
}

/**
 * The task's input, checked enough to trust (the app writes it: RenderTaskInput). Version 2
 * (before translations) has no `parts` and reads the same.
 */
function readInput(task: RenderTask): RenderTaskInput {
  const input = task.input as unknown as RenderTaskInput;
  const version = (input as { version?: unknown } | null)?.version;
  if (!input || typeof input !== "object" || (version !== 2 && version !== 3)) {
    throw new Error(`Unknown render task version: ${(input as { version?: unknown })?.version}`);
  }
  if (!input.segments?.hook?.voice?.key || !input.segments?.body?.presenter?.key) {
    throw new Error("The render task has no voice-over or presenter clip.");
  }
  // the database row decides the format (one task per format)
  return { ...input, format: task.format, broll: input.broll ?? [] };
}

/** Task folders left behind by a crash. */
async function removeOldTempDirs(tempDir: string, log: Logger) {
  const names = await readdir(tempDir).catch(() => [] as string[]);
  for (const name of names.filter((item) => item.startsWith(TEMP_PREFIX))) {
    const full = path.join(tempDir, name);
    const info = await stat(full).catch(() => null);
    if (info?.isDirectory()) {
      await rm(full, { recursive: true, force: true }).catch(() => {});
      log.info(`Removed old temp folder ${name}`);
    }
  }
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
