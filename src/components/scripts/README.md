# src/components/scripts

The script studio at `/app/create` (page: `src/app/(dashboard)/app/create/page.tsx`; server
actions `writeScripts` / `writeNewHook` in `actions.ts` next to it).

- `script-studio.tsx` — settings (product, brand kit, language, tone, ad length, hook styles,
  offer / festival) → **Write scripts** → the editor. Scripts stay in the page (not saved yet).
  Client.
- `script-editor.tsx` — 5 hook cards (pick one, edit, **New hook**), body, CTA, live character
  counts and seconds, a sticky bar with the total vs the ad length and warnings, content-rule
  warnings, **Copy script**. Client.
- `choice-chips.tsx` — `ChoiceChips` (radio chips) and `ChoiceCards` (checkbox cards with an
  example), real inputs kept for keyboards and screen readers.
