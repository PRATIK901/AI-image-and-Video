# src/components/scripts

- `script-editor.tsx` — the script editor used in step 2 of the create-ad wizard
  (`src/components/create`): hook cards (tick 1–5 of them: the first is the main ad, the others
  hook variations; **Make main**, **New hook**), how-many chips, body, CTA, live character counts
  and seconds, a sticky bar with the total vs the ad length and warnings, content-rule warnings
  (`FlagList`), **Copy script**. Client.

The script settings and **Write scripts** live in `src/components/create/step-script.tsx`; the
server actions `writeScripts` / `writeNewHook` in `src/app/(dashboard)/app/create/actions.ts`.
