import { spawn } from "node:child_process";

// Runs FFmpeg / FFprobe. A failed run throws with the last lines FFmpeg printed (the useful part).

export type Tools = { ffmpeg: string; ffprobe: string };

/** One FFmpeg step may take at most this long (a 30 s ad takes well under a minute). */
const STEP_TIMEOUT_MS = 10 * 60_000;

function run(
  command: string,
  args: string[],
  options: { cwd: string; signal?: AbortSignal; timeoutMs?: number },
) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(command, args, { cwd: options.cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = (stderr + chunk.toString()).slice(-8000); // keep the end only
    });

    const stop = () => child.kill("SIGKILL");
    const timer = setTimeout(stop, options.timeoutMs ?? STEP_TIMEOUT_MS);
    options.signal?.addEventListener("abort", stop, { once: true });

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new Error(`Couldn't start ${command}: ${error.message}`));
    });
    child.on("close", (code, killedBy) => {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", stop);
      if (code === 0) return resolve(stdout);
      if (options.signal?.aborted) return reject(new Error("Stopped."));
      const tail = stderr.trim().split("\n").slice(-12).join("\n");
      reject(new Error(`${command} failed (${killedBy ?? `exit ${code}`}):\n${tail}`));
    });
  });
}

export function ffmpeg(tools: Tools, args: string[], cwd: string, signal?: AbortSignal) {
  return run(tools.ffmpeg, ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", ...args], {
    cwd,
    signal,
  });
}

/** Length of a media file in seconds. */
export async function probeSeconds(tools: Tools, file: string, cwd: string) {
  const out = await run(
    tools.ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file],
    { cwd, timeoutMs: 60_000 },
  );
  const seconds = Number.parseFloat(out.trim());
  if (!Number.isFinite(seconds) || seconds <= 0)
    throw new Error(`Couldn't read the length of ${file}.`);
  return seconds;
}
