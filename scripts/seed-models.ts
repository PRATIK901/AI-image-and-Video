// Writes the AI model catalog (CLAUDE.md §5) and the ad tier presets into the database.
// Usage: npm run db:seed-models   (safe to run again: rows are matched by slug / tier and updated)
//        npm run db:seed-models -- --overwrite   (also undo changes made in /admin/models)
//
// The admin panel (/admin/models) can change a model's on / off, credits, cost, order and badge
// and the tier presets. If the database differs from this file on those, the script lists the
// differences and stops (nothing is written): copy the admin's changes into this file, or pass
// --overwrite to put this file's values back.
//
// What each column means:
// - endpoint_id: the provider's model id (fal endpoint, Prodia job type, OpenRouter model)
// - cost_usd_per_unit: what WE pay per `unit_size` units of `unit` (e.g. $0.06 per 1000 characters)
// - credits: what the USER pays for one use:
//     avatar  = one whole ad in that tier (presenter + voice + B-roll + script + render)
//     lipsync = one video in one extra language
//     image   = one product image set (4 images)
//     background_removal / upscale = one image (image studio tools)
//     animation = one 5-second product video ("Animate this image"; 10 s = twice)
//     voice / video / text / transcription = 0, because they are parts of an ad and included in its price
// The same endpoint may be listed once per type (e.g. Kling 3.0 Standard: ad B-roll = video,
// "Animate this image" = animation, with its own price).
// - credits_per_hook: avatar models only, one extra hook variation (new first 5 seconds)
//
// Checked 2026-12-17 on the providers' own pages. "CHECK" marks values to confirm by hand
// (see DOCUMENTATION.md → "AI model catalog"). Keep credits equal to creditCosts in
// config/pricing.ts.

import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "../src/lib/env.ts";
import type { Database } from "../src/lib/supabase/types.ts";

type ModelInsert = Database["public"]["Tables"]["models"]["Insert"];
type Tier = Database["public"]["Enums"]["ad_tier"];

const models: ModelInsert[] = [
  // ---------- talking presenters (avatar) ----------
  {
    // Checked on fal on 2026-12-24 (replaces FlashTalk): $0.05/s at 480p (what we send),
    // ×1.2 for audio over 15 s. Needs at least 5 s of audio: short hooks get silence added
    // (src/server/presenter-audio.ts). Our cost per 20 s Standard ad: ~₹164 (was ~₹111).
    slug: "h3-max-lip-sync-480p",
    name: "H3 Max Lip Sync (480p)",
    provider: "fal",
    endpoint_id: "minimax/h3-max/lip-sync/image-to-video",
    type: "avatar",
    tier: "standard",
    cost_usd_per_unit: 0.05,
    unit: "second",
    unit_size: 1,
    credits: 200,
    credits_per_hook: 50,
    badge: "Fast",
    description: "Standard AI presenter.",
    sort_order: 10,
  },
  {
    // DEPRECATED on fal ("no longer supported", seen 2026-12-17): off, kept because old jobs
    // point to it. $0.02/s.
    slug: "flashtalk",
    name: "FlashTalk",
    provider: "fal",
    endpoint_id: "fal-ai/flashtalk",
    type: "avatar",
    tier: "standard",
    cost_usd_per_unit: 0.02,
    unit: "second",
    unit_size: 1,
    credits: 200,
    credits_per_hook: 50,
    badge: "Fast",
    description: "Standard AI presenter (retired).",
    enabled: false,
    sort_order: 11,
  },
  {
    // Confirmed $0.0562/s.
    slug: "kling-avatar-v2-standard",
    name: "Kling AI Avatar v2 Standard",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/ai-avatar/v2/standard",
    type: "avatar",
    tier: "hd",
    cost_usd_per_unit: 0.0562,
    unit: "second",
    unit_size: 1,
    credits: 400,
    credits_per_hook: 50,
    badge: "HD",
    description: "Sharper, more realistic AI presenter.",
    sort_order: 20,
  },
  {
    // Confirmed $0.115/s.
    slug: "kling-avatar-v2-pro",
    name: "Kling AI Avatar v2 Pro",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/ai-avatar/v2/pro",
    type: "avatar",
    tier: "premium",
    cost_usd_per_unit: 0.115,
    unit: "second",
    unit_size: 1,
    credits: 1000,
    credits_per_hook: 50,
    badge: "Premium",
    description: "Our most lifelike AI presenter.",
    sort_order: 30,
  },
  {
    // Confirmed $0.16/s (an older fal docs page still says $0.14). Not used by any tier
    // yet, so it stays switched off.
    slug: "omnihuman-1.5",
    name: "OmniHuman 1.5",
    provider: "fal",
    endpoint_id: "fal-ai/bytedance/omnihuman/v1.5",
    type: "avatar",
    tier: "premium",
    cost_usd_per_unit: 0.16,
    unit: "second",
    unit_size: 1,
    credits: 1000,
    credits_per_hook: 50,
    badge: "Premium",
    description: "Expressive full-body AI presenter.",
    enabled: false,
    sort_order: 35,
  },

  // ---------- lip-sync (same ad, another language) ----------
  {
    // Confirmed $0.014 per input-video second, rounded up to 5 s. Input clips 2–10 s only,
    // so a 20 s ad is lip-synced in parts.
    slug: "kling-lipsync",
    name: "Kling LipSync",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/lipsync/audio-to-video",
    type: "lipsync",
    tier: null,
    cost_usd_per_unit: 0.014,
    unit: "second",
    unit_size: 1,
    credits: 50,
    credits_per_hook: null,
    badge: null,
    description: "Re-voices an ad in another language, lip-synced.",
    sort_order: 40,
  },

  // ---------- voice ----------
  {
    // Confirmed $0.06 per 1,000 characters (max 5,000 characters per request).
    slug: "minimax-speech-2.8-turbo",
    name: "MiniMax Speech 2.8 Turbo",
    provider: "fal",
    endpoint_id: "fal-ai/minimax/speech-2.8-turbo",
    type: "voice",
    tier: null,
    cost_usd_per_unit: 0.06,
    unit: "character",
    unit_size: 1000,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Natural AI voice-over.",
    sort_order: 50,
  },

  // ---------- speech-to-text (caption word timings) ----------
  {
    // Checked 2026-12-18 on fal: "$0.008 per minute of input audio" (30% more with keyterms,
    // which we don't use). Word-level start/end times; 99 languages (Hindi code unverified).
    // Chosen over fal-ai/whisper (no usable price on its page) and fal-ai/wizper (no word level).
    slug: "elevenlabs-scribe-v2",
    name: "ElevenLabs Scribe v2",
    provider: "fal",
    endpoint_id: "fal-ai/elevenlabs/speech-to-text/scribe-v2",
    type: "transcription",
    tier: null,
    cost_usd_per_unit: 0.008,
    unit: "second",
    unit_size: 60,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Word timings for captions.",
    sort_order: 55,
  },

  // ---------- B-roll video ----------
  {
    // Confirmed $0.2419/s at 720p (no "fal-ai/" prefix in this id). 480p exists but its
    // price isn't listed (CHECK). Clips 4–15 s. Too expensive for our prices, so no preset
    // uses it any more (2026-12-17).
    slug: "seedance-2.0-fast",
    name: "Seedance 2.0 Fast",
    provider: "fal",
    endpoint_id: "bytedance/seedance-2.0/fast/image-to-video",
    type: "video",
    tier: null,
    cost_usd_per_unit: 0.2419,
    unit: "second",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Product B-roll clips.",
    sort_order: 60,
  },
  {
    // Confirmed $0.084/s with audio off. B-roll of Standard and HD ads (chosen 2026-12-17
    // instead of Seedance 2.0 Fast, which made Standard ads lose money).
    slug: "kling-3.0-standard",
    name: "Kling 3.0 Standard",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/v3/standard/image-to-video",
    type: "video",
    tier: null,
    cost_usd_per_unit: 0.084,
    unit: "second",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Product B-roll clips.",
    sort_order: 65,
  },
  {
    // Confirmed $0.112/s with audio off ($0.168 with audio). Clips 3–15 s.
    slug: "kling-3.0-pro",
    name: "Kling 3.0 Pro",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/v3/pro/image-to-video",
    type: "video",
    tier: "premium",
    cost_usd_per_unit: 0.112,
    unit: "second",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Cinematic product B-roll clips.",
    sort_order: 70,
  },
  {
    // Prodia's documented Wan 2.2 Lightning job types (…lightning.img2vid.v0 / txt2vid.v0)
    // have NO published price (CHECK with ?price=true). This Tenstorrent-hosted variant of
    // the same model has a published flat price of $0.084 per video.
    slug: "wan-2.2-lightning",
    name: "Wan 2.2 Lightning (draft)",
    provider: "prodia",
    endpoint_id: "inference.tenstorrent.wan2-2-lightning.img2vid.v1",
    type: "video",
    tier: null,
    cost_usd_per_unit: 0.084,
    unit: "request",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: "Draft",
    description: "Fast, cheap draft preview of a clip.",
    sort_order: 80,
  },

  // ---------- images ----------
  {
    // Confirmed $0.04 per image (edit = starts from the product photo).
    slug: "seedream-4.5-edit",
    name: "Seedream 4.5",
    provider: "fal",
    endpoint_id: "fal-ai/bytedance/seedream/v4.5/edit",
    type: "image",
    tier: null,
    cost_usd_per_unit: 0.04,
    unit: "image",
    unit_size: 1,
    credits: 40,
    credits_per_hook: null,
    badge: null,
    description: "Studio and lifestyle product photos from your photo.",
    sort_order: 90,
  },
  {
    // Confirmed $0.04 per image (FLUX family).
    slug: "flux-kontext-pro",
    name: "FLUX.1 Kontext [pro]",
    provider: "fal",
    endpoint_id: "fal-ai/flux-pro/kontext",
    type: "image",
    tier: null,
    cost_usd_per_unit: 0.04,
    unit: "image",
    unit_size: 1,
    credits: 40,
    credits_per_hook: null,
    badge: null,
    description: "Precise product photo edits.",
    sort_order: 95,
  },

  // ---------- image studio tools (checked on fal's API pages 2026-12-19) ----------
  {
    // Bria RMBG 2.0: "$0.018 per image without a prompt" ($0.03 with one: we never send one).
    // in: image_url  out: image (PNG). Chosen over BiRefNet / rembg: those are billed by GPU
    // time and show no price per image.
    slug: "bria-rmbg-2.0",
    name: "Bria RMBG 2.0",
    provider: "fal",
    endpoint_id: "fal-ai/bria/background/remove",
    type: "background_removal",
    tier: null,
    cost_usd_per_unit: 0.018,
    unit: "image",
    unit_size: 1,
    credits: 5,
    credits_per_hook: null,
    badge: null,
    description: "Removes the background, keeps the product (transparent PNG).",
    sort_order: 100,
  },
  {
    // SeedVR2: "$0.001 per megapixel". in: image_url, upscale_mode "factor", upscale_factor
    // 1–10, output_format png|jpg|webp  out: image (url, width, height). Stored per image: a 2×
    // upscale of a 2048 px square is ~16.8 MP ≈ $0.017 (we allow sources up to 2560 px: up to
    // ~$0.026). Chosen over Recraft Crisp ($0.004, PNG input only), ESRGAN (billed per compute
    // second) and Clarity ($0.03 per megapixel).
    slug: "seedvr2-upscale",
    name: "SeedVR2 Upscale",
    provider: "fal",
    endpoint_id: "fal-ai/seedvr/upscale/image",
    type: "upscale",
    tier: null,
    cost_usd_per_unit: 0.02,
    unit: "image",
    unit_size: 1,
    credits: 5,
    credits_per_hook: null,
    badge: null,
    description: "Makes an image twice as big and sharper.",
    sort_order: 105,
  },
  {
    // "Animate this image": the B-roll model (Kling 3.0 Standard, $0.084/s with audio off,
    // clips 3–15 s, start image ≥300 px, aspect 0.4–2.5), priced per 5 seconds: a 5 s
    // video costs us ~$0.42 (~₹37).
    slug: "kling-3.0-standard-animate",
    name: "Kling 3.0 Standard",
    provider: "fal",
    endpoint_id: "fal-ai/kling-video/v3/standard/image-to-video",
    type: "animation",
    tier: null,
    cost_usd_per_unit: 0.084,
    unit: "second",
    unit_size: 1,
    credits: 75,
    credits_per_hook: null,
    badge: null,
    description: "Turns one of your images into a short product video.",
    sort_order: 110,
  },

  // ---------- safety checks of finished images and videos (free for users) ----------
  {
    // NSFW Checker (checked 2026-12-19 on its fal page): "$0.001 per image".
    // in: image_urls (list, only the first 10 are checked)  out: has_nsfw_concepts (list of
    // booleans, one per image). Used by src/server/output-safety.ts before a result is shown.
    slug: "x-ailab-nsfw",
    name: "NSFW Checker",
    provider: "fal",
    endpoint_id: "fal-ai/x-ailab/nsfw",
    type: "safety_check",
    tier: null,
    cost_usd_per_unit: 0.001,
    unit: "image",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Checks finished images and video frames for unsafe content.",
    sort_order: 300,
  },
  {
    // FFmpeg extract frame (checked 2026-12-19): "$0.0002 per second" (the page doesn't say
    // of input or output). in: video_url, frame_type first | middle | last  out: images[].url.
    // Takes the middle frame of a studio video for the NSFW check.
    slug: "ffmpeg-extract-frame",
    name: "FFmpeg extract frame",
    provider: "fal",
    endpoint_id: "fal-ai/ffmpeg-api/extract-frame",
    type: "frame_extract",
    tier: null,
    cost_usd_per_unit: 0.0002,
    unit: "second",
    unit_size: 1,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Takes one frame of a video for the safety check.",
    sort_order: 310,
  },

  // ---------- text (scripts and hooks) ----------
  {
    // Model id confirmed. OpenRouter lists several provider prices ($0.05–0.18 input,
    // $0.20–0.72 output per million tokens). Stored: $0.40 per million OUTPUT tokens, the
    // usual Google price (CHECK). Input tokens cost less. Re-checked 2026-12-18: still listed.
    // src/server/llm.ts (prompt help, moderation) uses OPENROUTER_MODEL instead (same default).
    slug: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    provider: "openrouter",
    endpoint_id: "google/gemini-2.5-flash-lite",
    type: "text",
    tier: null,
    cost_usd_per_unit: 0.4,
    unit: "token",
    unit_size: 1_000_000,
    credits: 0,
    credits_per_hook: null,
    badge: null,
    description: "Writes scripts and hooks.",
    sort_order: 100,
  },
];

// Which models each ad tier uses (CLAUDE.md §4). Change a slug here and run the script again.
const presets: {
  tier: Tier;
  avatar: string;
  voice: string;
  broll: string;
  brollClips: number;
  brollClipSeconds: number;
}[] = [
  {
    tier: "standard",
    avatar: "h3-max-lip-sync-480p",
    voice: "minimax-speech-2.8-turbo",
    broll: "kling-3.0-standard",
    brollClips: 2,
    brollClipSeconds: 5,
  },
  {
    tier: "hd",
    avatar: "kling-avatar-v2-standard",
    voice: "minimax-speech-2.8-turbo",
    broll: "kling-3.0-standard",
    brollClips: 2,
    brollClipSeconds: 5,
  },
  {
    tier: "premium",
    avatar: "kling-avatar-v2-pro",
    voice: "minimax-speech-2.8-turbo",
    broll: "kling-3.0-pro",
    brollClips: 2,
    brollClipSeconds: 5,
  },
];

const supabase = createClient<Database>(
  publicEnv.NEXT_PUBLIC_SUPABASE_URL,
  serverEnv.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

// ---------- stop before undoing changes made in /admin/models ----------

const overwrite = process.argv.includes("--overwrite");
const adminFields = ["enabled", "credits", "cost_usd_per_unit", "sort_order", "badge"] as const;
const [liveModels, livePresets] = await Promise.all([
  supabase
    .from("models")
    .select("id, slug, enabled, credits, cost_usd_per_unit, sort_order, badge"),
  supabase
    .from("ad_tier_presets")
    .select(
      "tier, avatar_model_id, voice_model_id, broll_model_id, broll_clips, broll_clip_seconds",
    ),
]);
if (liveModels.error) throw new Error(`Reading models failed: ${liveModels.error.message}`);
if (livePresets.error) throw new Error(`Reading presets failed: ${livePresets.error.message}`);

const differences: string[] = [];
const same = (a: unknown, b: unknown) =>
  typeof a === "number" || typeof b === "number"
    ? Number(a) === Number(b)
    : (a ?? null) === (b ?? null);
for (const model of models) {
  const live = liveModels.data.find((row) => row.slug === model.slug);
  if (!live) continue;
  const wanted = { enabled: true, sort_order: 0, badge: null, ...model };
  for (const field of adminFields) {
    if (!same(live[field], wanted[field])) {
      differences.push(
        `  ${model.slug}.${field}: database ${live[field]}, this file ${wanted[field]}`,
      );
    }
  }
}
const slugOf = new Map(liveModels.data.map((row) => [row.id, row.slug]));
for (const preset of presets) {
  const live = livePresets.data.find((row) => row.tier === preset.tier);
  if (!live) continue;
  const pairs: [string, unknown, unknown][] = [
    ["presenter", slugOf.get(live.avatar_model_id), preset.avatar],
    ["voice", slugOf.get(live.voice_model_id), preset.voice],
    ["B-roll", slugOf.get(live.broll_model_id), preset.broll],
    ["B-roll clips", live.broll_clips, preset.brollClips],
    ["clip seconds", live.broll_clip_seconds, preset.brollClipSeconds],
  ];
  for (const [label, inDatabase, inFile] of pairs) {
    if (!same(inDatabase, inFile)) {
      differences.push(
        `  ${preset.tier} tier ${label}: database ${inDatabase}, this file ${inFile}`,
      );
    }
  }
}
if (differences.length > 0 && !overwrite) {
  console.error(
    "The database differs from this file (probably changed in /admin/models):\n" +
      differences.join("\n") +
      "\nNothing was written. Copy those values into scripts/seed-models.ts, or run\n" +
      "  npm run db:seed-models -- --overwrite\nto put this file's values back.",
  );
  process.exit(1);
}

const saved = await supabase
  .from("models")
  .upsert(
    models.map((model) => ({ enabled: true, ...model })),
    { onConflict: "slug" },
  )
  .select("id, slug");
if (saved.error) throw new Error(`Saving models failed: ${saved.error.message}`);

const idOf = new Map(saved.data.map((model) => [model.slug, model.id]));
const id = (slug: string) => {
  const value = idOf.get(slug);
  if (!value) throw new Error(`Preset uses an unknown model: ${slug}`);
  return value;
};

const savedPresets = await supabase.from("ad_tier_presets").upsert(
  presets.map((preset) => ({
    tier: preset.tier,
    avatar_model_id: id(preset.avatar),
    voice_model_id: id(preset.voice),
    broll_model_id: id(preset.broll),
    broll_clips: preset.brollClips,
    broll_clip_seconds: preset.brollClipSeconds,
  })),
  { onConflict: "tier" },
);
if (savedPresets.error) throw new Error(`Saving presets failed: ${savedPresets.error.message}`);

console.log(`Saved ${saved.data.length} models:`);
for (const model of models) {
  console.log(
    `  ${model.type.padEnd(8)} ${model.slug.padEnd(26)} ${String(model.credits).padStart(5)} credits` +
      `${model.enabled === false ? "  (off)" : ""}`,
  );
}
console.log("Tier presets:");
for (const preset of presets) {
  console.log(
    `  ${preset.tier.padEnd(9)} ${preset.avatar} + ${preset.voice} + ${preset.brollClips}× ${preset.broll}`,
  );
}
