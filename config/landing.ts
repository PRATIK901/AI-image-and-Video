// Landing-page copy. Edit the words here; the components only handle layout.

export const heroContent = {
  badge: "New: Hindi & Hinglish AI presenters",
  // The part in `highlight` is shown with the violet -> cyan gradient.
  headline: { start: "Turn any product link into", highlight: "scroll-stopping UGC ads." },
  // NOTE: "~70% cheaper" compares our price per ad (Starter: ₹1,999 / $29 for ~10 ads)
  // with the public plans of other AI UGC tools. Re-check their prices before launch
  // and keep proof — comparative claims must be true and verifiable (ASCI / consumer law).
  subheadline:
    "Realistic AI presenters speak your product in Hindi, Hinglish or English. Paste a link and get ready-to-run vertical ads in minutes — about 70% cheaper than other AI UGC tools.",
  form: {
    label: "Product link",
    placeholder: "Paste your product link",
    button: "Generate my ad",
    invalid: "Please paste a valid product link, e.g. yourstore.in/product",
    note: "Free trial: 3 watermarked ads to try it out.",
  },
  trust: {
    label: "Built for brands on",
    platforms: ["Meta", "Instagram", "YouTube"] as const,
  },
  stats: [
    { value: "20s", label: "ads" },
    { value: "3", label: "languages" },
    { value: "5", label: "variations per click" },
  ],
};

export const howItWorksContent = {
  eyebrow: "How it works",
  title: "From product link to finished ads in four steps",
  description:
    "No shoot, no actors, no editor. Paste a link and get vertical ads you can upload to Meta and YouTube today.",
  steps: [
    {
      title: "Paste product link",
      description: "We read your product page: name, photos, price and key benefits.",
    },
    {
      title: "Pick presenter & language",
      description: "Choose an AI presenter and English, Hindi or Hinglish.",
    },
    {
      title: "AI writes hooks & script",
      description: "Several scroll-stopping hooks and a tight 20-second script, ready to edit.",
    },
    {
      title: "Get ads in 9:16, 4:5, 1:1",
      description: "Captioned ads with variations for A/B testing, sized for every placement.",
    },
  ],
};

// Script for the fake "See it work" demo. Pure front-end animation, no API calls.
// The store uses the reserved ".example" domain so it can never be a real shop.
// Hooks follow the script rules in CLAUDE.md: no fake testimonials, no medical or income claims.
export const demoContent = {
  title: "Try the flow",
  description: "Watch what happens after you paste a link.",
  button: { start: "See it work", running: "Working…", replay: "Replay" },
  productUrl: "https://glowstore.example/products/glow-serum",
  product: {
    title: "Glow Serum · 30 ml",
    price: 499,
    image: "/demo/serum.svg",
    imageAlt: "Glow Serum bottle",
    store: "glowstore.example",
  },
  hooks: [
    "Your morning routine, now one step shorter.",
    "POV: your skincare shelf finally has a favourite.",
    "Here's what ₹499 adds to your routine.",
  ],
  /** Which hook (0-based) the demo picks. */
  chosenHook: 1,
  // AI presenters are shown as initials until real AI-generated faces exist.
  presenters: [
    { name: "Aisha", initials: "AS" },
    { name: "Rohan", initials: "RO" },
    { name: "Meera", initials: "ME" },
    { name: "Kabir", initials: "KA" },
  ],
  /** Which presenter (0-based) the demo picks. */
  chosenPresenter: 2,
  language: "Hinglish",
  /** Which entry of config/samples.ts plays at the end. */
  sampleId: "sample-01",
};
