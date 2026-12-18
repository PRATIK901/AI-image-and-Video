# src/components/voices

- `voice-picker.tsx` — `VoicePicker`: filter by language / gender, ▶ play a voice's sample (one at
  a time), pick a voice, speed slider 0.9–1.15× (the sample plays at that speed). Used under
  step 4 (Voice & language) of the create-ad wizard (`/app/create`). Voices come from `listVoices()`
  (`src/server/dashboard.ts`), filled by `npm run voices:seed`. Client.
