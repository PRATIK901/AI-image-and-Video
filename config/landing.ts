// Landing-page copy. Edit the words here; the components only handle layout.
// Prices and credit numbers come from config/pricing.ts, so they always match the plans.

import {
  adsFor,
  creditCosts,
  creditValidity,
  freeTrial,
  getPlan,
  pricePerStandardAd,
} from "@config/pricing";
import { formatPrice, siteConfig, type NavLink } from "@config/site";

const starter = getPlan("starter");
const agency = getPlan("agency");
const standardCredits = creditCosts.standardAd.credits;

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
    note: `Free trial: ${freeTrial.ads} watermarked ads, no card needed.`,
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
        `Agency plan: about ${adsFor(agency.credits)} standard ads a month`,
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
// NOTE: keep these provable. Our numbers are calculated from config/pricing.ts
// (Starter plan price ÷ credits × credits per standard ad = ~₹200 / $2.9).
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
      ours: {
        value: `From ~${formatPrice(pricePerStandardAd(starter, "INR"), "INR")}`,
        note: `${formatPrice(pricePerStandardAd(starter, "USD"), "USD", 1)} per standard 20s ad`,
      },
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
  footnote: `Prices as of December 2026. Ours: Starter plan, ${formatPrice(starter.price.INR, "INR")} / ${formatPrice(starter.price.USD, "USD")} for ${starter.credits.toLocaleString("en-IN")} credits; a standard 20-second ad uses ${standardCredits} credits. Creator UGC: typical freelance creator rates. Other AI tools: typical entry-plan price per talking video. Competitor prices vary by plan and change often.`,
};

export const finalCtaContent = {
  title: "Your next winning ad is one link away",
  description: `Start free with ${freeTrial.ads} watermarked ads, no card needed. No shoot, no actors, no waiting.`,
  secondary: "See pricing",
};

// Pricing page + home pricing section. Plan data itself lives in config/pricing.ts.
export const pricingContent = {
  eyebrow: "Pricing",
  title: "Simple plans. Pay in credits.",
  description:
    "Every plan includes monthly credits you can spend on any ad, hook, image set or translation.",
  homeTitle: "Plans that grow with your ads",
  homeLink: "Compare credits, calculator & FAQ",
  /** Hidden heading above the plan cards on /pricing (keeps the heading order for screen readers). */
  plansTitle: "Monthly plans",
  currencyLabel: "Currency",
  yearly: "Yearly — coming soon",
  priceNote: "Billed monthly. Taxes may apply at checkout.",
  trial: {
    title: `Try it free: ${freeTrial.ads} ${freeTrial.tier.toLowerCase()} ads`,
    description: `Get ${freeTrial.credits} trial credits — enough for ${freeTrial.ads} ${freeTrial.tier.toLowerCase()} ads (watermarked), valid for ${creditValidity.trialDays} days. No card needed.`,
    button: "Start free trial",
  },
  creditsTable: {
    title: "What credits buy",
    description: "Spend your credits on any mix of these.",
  },
  calculator: {
    title: "Which plan do I need?",
    description: "Tell us how many ads you want each month.",
    adsLabel: "How many ads per month?",
    tierLabel: "Ad quality",
    tooBig: (credits: string) =>
      `That's more than our biggest plan (${credits} credits). Talk to us about a custom plan.`,
    contact: "Contact us",
  },
  faqTitle: "Pricing questions",
};

// FAQ answers. NOTE: items marked DRAFT are business decisions — confirm them (and match
// the Terms / Refund Policy) before launch.
export const pricingFaq: { question: string; answer: string; link?: NavLink }[] = [
  {
    // Decided 2026-12-19 (Prompt 38): numbers from creditValidity in config/pricing.ts.
    question: "Do unused credits roll over?",
    answer: `Yes, once: unused plan credits stay for ${creditValidity.planRolloverMonths} more month after the month they came with, then expire. Extra credit packs last ${creditValidity.topUpMonths} months, free-trial credits ${creditValidity.trialDays} days. We always use the credits that expire first.`,
  },
  {
    question: "Is there a watermark?",
    answer: `Only on the free trial: the ${freeTrial.ads} trial ads carry a small watermark. Ads made on any paid plan have no watermark.`,
  },
  {
    question: "Which languages can my ads use?",
    answer:
      "English, Hindi and Hinglish today, with AI presenters and natural voices. Tamil, Telugu, Bengali and Marathi are coming next. You can also turn any ad into another language with lip-sync.",
  },
  {
    // DRAFT: confirm with the payment provider's subscription rules.
    question: "Can I cancel anytime?",
    answer:
      "Yes. Cancel from your billing settings in a few clicks. Your plan and credits stay active until the end of the month you've paid for.",
  },
  {
    question: "Can I use the ads commercially?",
    answer:
      "Yes. Ads made on a paid plan can run on Meta, Instagram, YouTube and anywhere else you advertise. Every presenter is AI-generated (never a real person without consent) and each ad is labelled as AI-generated in its file details, as Indian rules require.",
  },
  {
    // DRAFT: must match the Refund Policy page.
    question: "Do you offer refunds?",
    answer:
      "If a generation fails, its credits are returned to your balance automatically. For plan payments, see our",
    link: siteConfig.links.refunds,
  },
];
