import "server-only";

import { presenterAudioMinSeconds } from "@/lib/generation-inputs";
import { padMp3 } from "@/lib/mp3-pad";
import { getObject, uploadBuffer } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { storageKeys } from "@/lib/uploads";

// The voice-over a presenter job is sent. Some presenter models refuse short audio (H3 Max Lip
// Sync: under 5 s, common for hooks): they get a copy with silence added at the end, saved
// next to the job's files. The ad itself keeps the original voice-over, and the render worker
// cuts the presenter clip to its length, so the silence never shows.

/** Voice files are small; anything bigger isn't a voice-over. */
const MAX_VOICE_BYTES = 10 * 1024 * 1024;

export async function presenterAudioUrl(
  jobId: string,
  voice: { key: string; url: string },
): Promise<string> {
  const { data: job } = await createSupabaseAdminClient()
    .from("jobs")
    .select("workspace_id, kind, models(endpoint_id)")
    .eq("id", jobId)
    .maybeSingle();
  const minSeconds = job?.models ? presenterAudioMinSeconds(job.models.endpoint_id) : 0;
  if (!job || job.kind !== "avatar" || minSeconds === 0) return voice.url;

  let bytes: Uint8Array;
  try {
    bytes = await readBytes(voice.key);
  } catch (error) {
    // can't read it: send it as it is (the provider refuses it if it's too short → refund)
    console.warn(`Presenter job ${jobId}: couldn't read the voice-over to pad it.`, error);
    return voice.url;
  }
  const padded = padMp3(bytes, minSeconds);
  if (!padded) {
    // not an MP3 we can read: send it as it is (the provider says if it's too short)
    console.warn(`Presenter job ${jobId}: voice-over isn't a readable MP3, sent unchanged.`);
    return voice.url;
  }
  if (padded.unchanged) return voice.url;
  const saved = await uploadBuffer(
    storageKeys.jobOutput(job.workspace_id, jobId, "voice-padded.mp3"),
    padded.bytes,
    { contentType: "audio/mpeg", aiGenerated: true },
  );
  return saved.url;
}

async function readBytes(key: string): Promise<Uint8Array> {
  const { stream, size } = await getObject(key);
  if (size !== null && size > MAX_VOICE_BYTES) throw new Error(`Voice-over ${key} is too big.`);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
