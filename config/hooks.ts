// Hook library for ad scripts: the opening line (first 3–5 seconds) that stops the scroll.
// `description` and `example` are shown in the create-ad wizard (step 2); `guidance` is what the script
// writer (src/server/scripts.ts) is told about each style. Every style must respect CLAUDE.md
// rule 6: no fake personal testimonials, no medical claims, no income claims.

export type HookStyle = {
  id: string;
  name: string;
  /** One line for the user. */
  description: string;
  /** Example opening line (English). The real hook is written per product. */
  example: string;
  /** Instructions for the text model. */
  guidance: string;
  /** Extra input this style uses when the user gives it (otherwise it does without). */
  uses?: "offer" | "festival";
};

export const hookStyles = [
  {
    id: "problem-solution",
    name: "Problem → solution",
    description: "Name a problem your buyer knows, then show the product as the fix.",
    example: "Tired of serums that leave your face sticky? Meet this one.",
    guidance:
      "Open with a relatable everyday problem of the target customer (from the pain points), then introduce the product as the easy answer.",
  },
  {
    id: "unboxing",
    name: "Unboxing",
    description: "The excitement of opening the box and seeing the product for the first time.",
    example: "Okay, let's open this… look at that packaging.",
    guidance:
      "Sound like opening the package right now: what's inside, how it looks and feels. Describe only what a buyer can see in the box; no results.",
  },
  {
    id: "testimonial-style",
    name: "Friend's recommendation",
    description: "Sounds like a friend's honest tip, without fake personal results or reviews.",
    example: "If you hate heavy creams, you need to try this.",
    guidance:
      "Talk like a friend recommending it to the viewer ('you'). You may describe what using it is like (texture, smell, how it's applied). Never claim personal results, a time-based experience ('I used it for 30 days'), reviews, ratings or customer numbers.",
  },
  {
    id: "three-reasons",
    name: "3 reasons",
    description: "A quick countdown of three reasons to buy.",
    example: "3 reasons this serum belongs on your dressing table.",
    guidance:
      "Promise exactly three reasons in the hook; the body should then give the three reasons, taken from the benefits.",
  },
  {
    id: "offer-urgency",
    name: "Offer & urgency",
    description: "Lead with the deal and a reason to act now.",
    example: "This price won't stay for long — here's why it's worth it.",
    guidance:
      "Lead with the offer the user gave. If there is none, lead with the price or value instead. Never invent discounts, deadlines, stock levels or 'only X left'.",
    uses: "offer",
  },
  {
    id: "before-after",
    name: "Before / after",
    description: "Contrast life before and after the product, with no medical or body results.",
    example: "Before: 10 minutes of fuss every morning. After: one step and done.",
    guidance:
      "Contrast the routine, effort, time, mess or look-and-feel before and after using the product. Never promise body or health results (no 'acne gone', 'hair fall stopped', 'lost 5 kg', 'clinically proven').",
  },
  {
    id: "pov",
    name: "POV",
    description: "A 'POV:' line that drops the viewer into a familiar moment.",
    example: "POV: you finally found a sunscreen that doesn't leave a white cast.",
    guidance:
      "Start with 'POV:' (or the natural equivalent in the language) and a relatable moment of the target customer that leads to the product.",
  },
  {
    id: "festival-offer",
    name: "Festival offer",
    description: "Tie the product to a festival or sale season (Diwali, Holi, weddings…).",
    example: "This Diwali, gift something they'll actually use.",
    guidance:
      "Tie the product to the festival the user named (gifting, celebrating, getting ready). If none is named, use a general festive-season mood. Mention an offer only if the user gave one; never give a festival date.",
    uses: "festival",
  },
] as const satisfies readonly HookStyle[];

export type HookStyleId = (typeof hookStyles)[number]["id"];
export const hookStyleIds = hookStyles.map((style) => style.id) as [HookStyleId, ...HookStyleId[]];

/** Picked when the studio opens. */
export const defaultHookStyles: HookStyleId[] = [
  "problem-solution",
  "three-reasons",
  "pov",
  "testimonial-style",
];

export const hookStyleById = (id: HookStyleId): HookStyle =>
  hookStyles.find((style) => style.id === id)!;
