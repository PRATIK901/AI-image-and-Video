# src/components/create

The create-ad wizard at `/app/create` (page: `src/app/(dashboard)/app/create/page.tsx`).

- `ad-wizard.tsx` — the wizard: progress bar, sliding steps (Motion; only a fade for reduced
  motion), Back / Next bar, focus moves to each step's heading. Saves the draft about a second
  after every change (`saveDraft`, one save at a time) and puts `?draft=<id>` in the address.
- `wizard-progress.tsx` — the gradient progress bar and the 7 step buttons (a step opens once the
  steps before it are done).
- `wizard-types.ts` — what the page passes in (`WizardData`) and the props every step gets.
- `step-product.tsx` — 1. pick a product, or paste a link / add one (`AddProductDialog` with
  `onAdded`).
- `step-script.tsx` — 2. language, tone, length, hook styles, offer → **Write scripts** →
  `ScriptEditor` (tick 1–5 hooks).
- `step-presenter.tsx` — 3. 3 recommended presenters (`recommendPresenters()`), then the whole
  library (`PresenterBrowser`, filtered to the ad's language).
- `step-voice.tsx` — 4. language + `VoicePicker` locked to that language + speed.
- `step-style.tsx` — 5. tier cards (badge, credits, example video with a pause button, trial
  lock), B-roll, end card, music, 5 caption styles, brand kit. Exports `TrialNote`.
- `step-formats.tsx` — 6. 9:16 / 4:5 / 1:1 (at least one).
- `step-review.tsx` — 7. summary with **Edit** per part, live price (`priceDraft` →
  `estimateCredits()`), balance after, **Generate** (`generateAd`).
- `draft-list.tsx` — "Continue a draft" cards (delete with `deleteDraft`).

The draft's shape and checks are in `src/lib/ad-draft.ts`; the actions in
`src/app/(dashboard)/app/create/draft-actions.ts`.
