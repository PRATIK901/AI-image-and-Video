// The public changelog (/changelog) and the in-app "What's new" popup. Newest entry FIRST.
// Add an entry when something users can see ships; every line must be true today (no
// promises, no prices typed here). `id` never changes once published: the popup remembers the
// newest id each person has seen (profiles.whats_new_seen).

export type ChangelogTag = "new" | "improved" | "fixed";

export type ChangelogEntry = {
  /** Stable, unique, e.g. "2026-12-24-beta". */
  id: string;
  /** YYYY-MM-DD (India time), the day it shipped. */
  date: string;
  title: string;
  summary: string;
  items: string[];
  tag: ChangelogTag;
};

export const changelogTagLabels: Record<ChangelogTag, string> = {
  new: "New",
  improved: "Improved",
  fixed: "Fixed",
};

export const changelog: ChangelogEntry[] = [
  {
    id: "2026-12-24-your-data",
    date: "2026-12-24",
    title: "Download or delete your data",
    summary: 'Settings now has a "Your data" section.',
    items: [
      "Download my data: a ZIP with your finished ads, product photos, logos, images and account details.",
      "Delete account: removes your ads, files and account for good, right away.",
    ],
    tag: "new",
  },
  {
    id: "2026-12-24-standard-presenter",
    date: "2026-12-24",
    title: "A new presenter model for Standard ads",
    summary: "Standard ads (and free-trial ads) now use a newer lip-sync model for the presenter.",
    items: [
      "The presenter's lips follow the voice-over with a newer model.",
      "Standard ads cost the same number of credits as before.",
    ],
    tag: "improved",
  },
  {
    id: "2026-12-24-beta",
    date: "2026-12-24",
    title: "The beta is open",
    summary: "Invite codes, referral rewards and a feedback button for everyone in the beta.",
    items: [
      "Have an invite code? Add it under Billing & credits for extra credits.",
      "Invite a friend from “Invite friends”: you both get bonus credits after their first ad.",
      "Tell us what to fix with “Send feedback” in your account menu (a screenshot helps).",
    ],
    tag: "new",
  },
  {
    id: "2026-12-19-translate",
    date: "2026-12-19",
    title: "Translate an ad",
    summary: "Turn a finished ad into English, Hindi or Hinglish with a new voice and lip-sync.",
    items: [
      "Open an ad → Translate, pick the language and check the new script.",
      "The presenter's lips follow the new voice; B-roll and captions are reused.",
    ],
    tag: "new",
  },
  {
    id: "2026-12-19-image-studio",
    date: "2026-12-19",
    title: "Image studio",
    summary:
      "Product photo sets in ready-made scenes, plus background remove, upscale and animate.",
    items: [
      "Make a set of product images in a scene of your choice.",
      "Remove a background, upscale a picture or turn it into a short video.",
      "Put text and your logo on an image in the creative editor.",
    ],
    tag: "new",
  },
  {
    id: "2026-12-19-ab-pack",
    date: "2026-12-19",
    title: "More hooks and the A/B pack",
    summary: "Order new opening hooks for a finished ad and download every version at once.",
    items: [
      "Each new hook reuses the rest of the ad, so it costs less than a new ad.",
      "The A/B pack is a ZIP with every version and a sheet to track them.",
    ],
    tag: "new",
  },
  {
    id: "2026-12-18-captions",
    date: "2026-12-18",
    title: "Captions in 5 styles",
    summary: "Word-by-word captions timed to the voice, kept clear of the app buttons.",
    items: [
      "Pick a caption style when you create an ad.",
      "Fix a word after the ad is made: the video is redone without spending credits.",
    ],
    tag: "new",
  },
];

/** The newest entry (the popup's "seen" mark). */
export const latestChangelogId = changelog[0]?.id ?? null;
