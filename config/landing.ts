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

// Features bento grid. Layout and icons live in features-bento.tsx (matched by id).
// NOTE: "40+" presenters must be true at launch: update the number to the real count.
export const featuresContent = {
  eyebrow: "Features",
  title: "Everything you need to ship ads that sell",
  description: "One tool replaces the shoot, the actor, the voice-over artist and the editor.",
  presenterCount: "40+",
  items: [
    {
      id: "presenters",
      title: "40+ Indian & global AI presenters",
      description:
        "Realistic AI-generated presenters your customers relate to. Every face is AI, never a real person without consent.",
    },
    {
      id: "voices",
      title: "Hindi, Hinglish & English voices",
      description:
        "Natural voices in the language your customers scroll in. Tamil, Telugu, Bengali and Marathi are coming next.",
    },
    {
      id: "hooks",
      title: "5 hook variations per click",
      description: "Test five different openings and keep the winner.",
    },
    {
      id: "import",
      title: "Product link import",
      description: "Paste a link. We pull the name, photos, price and key benefits.",
    },
    {
      id: "captions",
      title: "Auto captions",
      description: "Word-by-word captions styled to stop the scroll. Made for sound-off viewing.",
    },
    {
      id: "brand-kit",
      title: "Brand kit",
      description: "Your logo, colours, fonts and end card on every ad.",
    },
    {
      id: "formats",
      title: "Multi-format export",
      description: "9:16, 4:5 and 1:1 for Reels, Stories, Shorts and feeds.",
    },
    {
      id: "translate",
      title: "Translate any ad",
      description: "Turn a winning ad into another language with lip-sync.",
    },
    {
      id: "images",
      title: "Product image sets",
      description: "Four on-brand product images per set for listings and ads.",
    },
    {
      id: "festivals",
      title: "Indian festival templates",
      description: "Seasonal hooks, offers and end cards, ready when the sale starts.",
    },
  ],
  festivals: ["Diwali sale", "Holi offer", "Wedding season", "Raksha Bandhan", "New Year"],
};

// Use-case tabs. sampleId picks the video from config/samples.ts.
export const useCasesContent = {
  eyebrow: "Use cases",
  title: "Built for the way Indian D2C brands sell",
  description: "Pick your category and see what an ad can look like.",
  cases: [
    {
      id: "beauty",
      label: "Beauty & skincare",
      sampleId: "sample-06",
      pitch:
        "Show your routine, textures and shades with presenters your customers see themselves in.",
      benefits: [
        "Routine and how-to style ads in minutes",
        "Scripts avoid medical and miracle claims",
        "A hook for every shade, size and variant",
      ],
    },
    {
      id: "fashion",
      label: "Fashion",
      sampleId: "sample-09",
      pitch: "Launch every drop with styling stories and festive hooks that match the season.",
      benefits: [
        "Wedding-season and festive templates",
        "One ad per collection, colour or fit",
        "Vertical formats for Reels and Shorts",
      ],
    },
    {
      id: "food",
      label: "Food & beverage",
      sampleId: "sample-07",
      pitch: "Make the craving happen in the first three seconds.",
      benefits: [
        "Taste, recipe and combo-style hooks",
        "Hindi and Hinglish voices for every region",
        "Offers and prices shown in captions",
      ],
    },
    {
      id: "gadgets",
      label: "Gadgets",
      sampleId: "sample-08",
      pitch: "Explain features fast, before the thumb moves on.",
      benefits: [
        "Feature-by-feature scripts",
        "Spec callouts in captions",
        "Product image sets for your listings",
      ],
    },
    {
      id: "agencies",
      label: "Agencies",
      sampleId: "sample-05",
      pitch: "Deliver more creatives to more clients, without booking more shoots.",
      benefits: [
        "A separate brand kit for every client",
        "Many variations per brief for A/B testing",
        "Agency plan: about 60 standard ads a month",
      ],
    },
  ],
};

// "Speak your customer's language": the same ad in three languages.
// Videos come from languageSamples in config/samples.ts.
export const languageContent = {
  eyebrow: "Multilingual",
  title: "Speak your customer's language",
  description:
    "Same product, same presenter. Switch the language in one click and reach shoppers in the language they actually scroll in.",
  options: [
    {
      language: "English",
      label: "English",
      lang: "en-IN",
      caption: "Morning skincare, now in just one step.",
    },
    {
      language: "Hindi",
      label: "हिंदी",
      lang: "hi",
      caption: "सुबह का स्किनकेयर, अब सिर्फ़ एक स्टेप में।",
    },
    {
      language: "Hinglish",
      label: "Hinglish",
      lang: "hi-Latn",
      caption: "Morning skincare, ab sirf ek step mein.",
    },
  ] as const,
  points: [
    "Lip-synced to every language",
    "Native-sounding Indian voices",
    "Re-use a winning ad instead of re-shooting it",
  ],
};

// Comparison table.
// NOTE: keep these provable. Ours: Starter plan ₹1,999 / $29 for 2,000 credits; a standard
// 20s ad uses 200 credits = ₹199.90 / $2.90. Update if plans or credit prices change.
// Competitor figures are typical market prices: re-check them and keep screenshots as proof.
export const comparisonContent = {
  eyebrow: "Compare",
  title: "More ads, less spend, no waiting",
  description: "How a standard ad compares with the usual options.",
  // The first column is always the brand name from config/site.ts.
  columns: { creator: "Creator-made UGC", ai: "Other AI UGC tools" },
  rows: [
    {
      label: "Price per ad",
      ours: { value: "From ~₹200", note: "$2.9 per standard 20s ad" },
      creator: { value: "$150–500", note: "per video" },
      ai: { value: "~$11", note: "per talking video" },
    },
    {
      label: "Time to first ad",
      ours: { value: "Minutes" },
      creator: { value: "Days to weeks", note: "brief, ship product, shoot, edit" },
      ai: { value: "Minutes" },
    },
    {
      label: "Languages",
      ours: { value: "English, Hindi, Hinglish", note: "more Indian languages coming" },
      creator: { value: "What the creator speaks" },
      ai: { value: "Varies by tool" },
    },
    {
      label: "Variations",
      ours: { value: "5 hooks per click", note: "only the first 5s is re-made" },
      creator: { value: "Re-shoots cost extra" },
      ai: { value: "Usually a new full video" },
    },
  ],
  footnote:
    "Prices as of December 2026. Ours: Starter plan, ₹1,999 / $29 for 2,000 credits; a standard 20-second ad uses 200 credits. Creator UGC: typical freelance creator rates. Other AI tools: typical entry-plan price per talking video. Competitor prices vary by plan and change often.",
};

export const finalCtaContent = {
  title: "Your next winning ad is one link away",
  description: "Start free with 3 watermarked ads. No shoot, no actors, no waiting.",
  secondary: "See pricing",
};
