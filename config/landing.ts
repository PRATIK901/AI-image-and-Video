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
