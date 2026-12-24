// Test data for the end-to-end tests: ONE invented test presenter and ONE test voice, in a
// LOCAL Supabase only (GitHub Actions: `npm run test:e2e:seed`, after `npm run db:seed-models`).
// Real presenters and voices come from paid generator scripts; these rows only point at files
// the fake services already have. Re-runnable (upserts by slug / voice id).

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url) || !key) {
  console.error("Refusing to seed: NEXT_PUBLIC_SUPABASE_URL must be a LOCAL Supabase (127.0.0.1).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

const { data: voiceModel, error: modelError } = await db
  .from("models")
  .select("id")
  .eq("slug", "minimax-speech-2.8-turbo")
  .single();
if (modelError || !voiceModel) {
  console.error("Run `npm run db:seed-models` first (no MiniMax voice model).");
  process.exit(1);
}

const presenter = await db.from("presenters").upsert(
  {
    slug: "e2e-test-presenter",
    name: "Test Presenter",
    gender: "female",
    age_range: "20s",
    region: "india",
    setting: "studio",
    vibe: ["friendly"],
    languages: ["english", "hindi", "hinglish"],
    description: "Invented person for automated tests.",
    source_image_key: "e2e/presenter.png",
    preview_image_key: "e2e/presenter.png",
    is_ai_generated: true,
    enabled: true,
  },
  { onConflict: "slug" },
);
if (presenter.error) throw new Error(`Presenter: ${presenter.error.message}`);

const voice = await db.from("voices").upsert(
  {
    name: "Test Voice",
    provider: "minimax",
    provider_voice_id: "Wise_Woman",
    language: "english",
    language_boost: "English",
    model_id: voiceModel.id,
    gender: "female",
    accent: "Indian English",
    style: "warm",
    enabled: true,
  },
  { onConflict: "provider,provider_voice_id,language" },
);
if (voice.error) throw new Error(`Voice: ${voice.error.message}`);

console.log("E2E test presenter and voice are ready.");
