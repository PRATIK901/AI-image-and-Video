// Indian festival and sale-season ad templates (Templates page + suggestions on /app).
// `months` (1–12) are when a template is suggested. Festivals that follow the lunar calendar
// move every year, so `when` says "date varies" — never promise an exact date for those.

export type FestivalTemplate = {
  id: string;
  name: string;
  emoji: string;
  when: string;
  months: number[];
  description: string;
  /** Example opening line, shown as inspiration (the real script is generated per product). */
  hook: string;
};

export const festivalTemplates: FestivalTemplate[] = [
  {
    id: "christmas-gifting",
    name: "Christmas gifting",
    emoji: "🎄",
    when: "25 December",
    months: [11, 12],
    description: "Gift guides and last-minute delivery offers.",
    hook: "Still looking for the perfect Secret Santa gift?",
  },
  {
    id: "new-year-sale",
    name: "New Year sale",
    emoji: "🎆",
    when: "31 Dec – 1 Jan",
    months: [12, 1],
    description: "New year, new routine — resolution-style offers.",
    hook: "New year, new you? Start with this.",
  },
  {
    id: "pongal-sankranti",
    name: "Pongal & Makar Sankranti",
    emoji: "🪁",
    when: "Mid-January",
    months: [1],
    description: "Harvest-festival offers for South and West India.",
    hook: "This Sankranti, treat yourself to something new.",
  },
  {
    id: "republic-day-sale",
    name: "Republic Day sale",
    emoji: "🇮🇳",
    when: "26 January",
    months: [1],
    description: "Long-weekend sale ads with a proud, Made-in-India feel.",
    hook: "Made in India, loved everywhere — and on sale this weekend.",
  },
  {
    id: "valentines-day",
    name: "Valentine's Day",
    emoji: "💝",
    when: "14 February",
    months: [1, 2],
    description: "Couple gifting and self-love bundles.",
    hook: "Forget flowers. Here's a gift they'll actually use.",
  },
  {
    id: "holi-offer",
    name: "Holi offer",
    emoji: "🎨",
    when: "February–March (date varies)",
    months: [2, 3],
    description: "Colourful, playful ads — skin and hair care after Holi.",
    hook: "Played Holi? Here's how to get the colour off.",
  },
  {
    id: "eid-festive",
    name: "Eid festive edit",
    emoji: "🌙",
    when: "Date varies each year",
    months: [3, 4],
    description: "Festive outfits, gifting and family-feast ads.",
    hook: "Your Eid look isn't complete without this.",
  },
  {
    id: "summer-sale",
    name: "Summer sale",
    emoji: "☀️",
    when: "April–May",
    months: [4, 5],
    description: "Beat-the-heat products and holiday packing.",
    hook: "43 degrees outside? Your skin needs this.",
  },
  {
    id: "end-of-season-sale",
    name: "End of season sale",
    emoji: "🏷️",
    when: "June–July",
    months: [6, 7],
    description: "Clearance and bundle offers before the new season.",
    hook: "Last chance — once it's gone, it's gone.",
  },
  {
    id: "raksha-bandhan",
    name: "Raksha Bandhan",
    emoji: "🎁",
    when: "August (date varies)",
    months: [7, 8],
    description: "Gifts for brothers and sisters, near or far.",
    hook: "Still haven't picked a Rakhi gift? We've got you.",
  },
  {
    id: "independence-day-sale",
    name: "Independence Day sale",
    emoji: "🇮🇳",
    when: "15 August",
    months: [8],
    description: "Freedom-sale offers on Indian-made products.",
    hook: "Celebrate freedom with a deal that's made in India.",
  },
  {
    id: "onam",
    name: "Onam",
    emoji: "🌼",
    when: "August–September (date varies)",
    months: [8, 9],
    description: "Kerala's harvest festival — traditional wear and sadya treats.",
    hook: "Onam is here — dress the part.",
  },
  {
    id: "navratri-durga-puja",
    name: "Navratri & Durga Puja",
    emoji: "🪘",
    when: "September–October (dates vary)",
    months: [9, 10],
    description: "Nine nights of outfits, garba and pandal looks.",
    hook: "Nine nights, nine looks. Ready?",
  },
  {
    id: "diwali-sale",
    name: "Diwali sale",
    emoji: "🪔",
    when: "October–November (date varies)",
    months: [9, 10, 11],
    description: "The biggest shopping season — gift boxes and festive offers.",
    hook: "This Diwali, gift something they'll actually love.",
  },
  {
    id: "wedding-season",
    name: "Wedding season",
    emoji: "💍",
    when: "November–February",
    months: [11, 12, 1, 2],
    description: "Shaadi-ready looks, gifting and glow-up routines.",
    hook: "Three weddings this month? Here's your secret.",
  },
];

/** Templates for this month and next (in calendar order), e.g. upcomingTemplates(12) in December. */
export function upcomingTemplates(month: number, count = 4): FestivalTemplate[] {
  const next = (month % 12) + 1;
  return festivalTemplates
    .filter((template) => template.months.includes(month) || template.months.includes(next))
    .sort((a, b) => Number(!a.months.includes(month)) - Number(!b.months.includes(month)))
    .slice(0, count);
}
