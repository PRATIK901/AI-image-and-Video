import { adTemplates, type AdTemplate } from "@config/templates";
import { defaultScriptSettings } from "@/lib/ad-draft";

// Ad templates: when one is "Trending now", which ones the home page shows, and what a
// template fills into a new create-ad draft. Pure (tested in templates.test.ts): the caller
// passes today's date in India ("YYYY-MM-DD", from indiaToday()).

/** Fixed-date festivals trend this many days before (and a couple of days after). */
export const TRENDING_DAYS_BEFORE = 30;
const DAYS_AFTER = 2;
/** Seasons (weddings, monsoon) trend this many days before they start. */
const WINDOW_DAYS_BEFORE = 14;

/** Today's date in India, "YYYY-MM-DD". Call only where reading the clock is allowed. */
export const indiaToday = (now: Date) =>
  now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const dayNumber = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!) / 86_400_000;
};

const pad = (value: number) => String(value).padStart(2, "0");

export type SeasonInfo = {
  trending: boolean;
  /** "In 6 days", "Coming up", "In season", "Starts soon", "On now". */
  label: string;
  /** For sorting: days until it (0 while it is on). */
  daysAway: number;
};

/** Is the template in season around `today`? null for templates without a season. */
export function seasonInfo(template: Pick<AdTemplate, "season">, today: string): SeasonInfo | null {
  const season = template.season;
  if (!season) return null;
  const now = dayNumber(today);
  const year = Number(today.slice(0, 4));

  if (season.kind === "window") {
    let start = dayNumber(`${year}-${season.from}`);
    let end = dayNumber(`${year}-${season.to}`);
    if (end < start) {
      // runs over New Year: the window that holds or follows today
      if (now <= end) start = dayNumber(`${year - 1}-${season.from}`);
      else end = dayNumber(`${year + 1}-${season.to}`);
    } else if (now > end) {
      start = dayNumber(`${year + 1}-${season.from}`);
      end = dayNumber(`${year + 1}-${season.to}`);
    }
    if (now >= start && now <= end) return { trending: true, label: "In season", daysAway: 0 };
    const days = start - now;
    return { trending: days <= WINDOW_DAYS_BEFORE, label: "Starts soon", daysAway: days };
  }

  const dates =
    season.kind === "fixed"
      ? [year, year + 1].map((y) => `${y}-${pad(season.month)}-${pad(season.day)}`)
      : season.dates;
  const next = dates
    .map((date) => dayNumber(date) - now)
    .filter((days) => days >= -DAYS_AFTER)
    .sort((a, b) => a - b)[0];
  if (next === undefined) return null; // lunar dates not listed for this year yet
  const trending = next <= TRENDING_DAYS_BEFORE;
  if (next <= 0) return { trending, label: "On now", daysAway: 0 };
  // lunar dates are approximate: never count the days for them
  const label =
    season.kind === "dates"
      ? next <= 7
        ? "This week"
        : "Coming up"
      : next === 1
        ? "Tomorrow"
        : `In ${next} days`;
  return { trending, label, daysAway: next };
}

/** Templates trending now: festivals by how soon they are, then seasons that are on. */
export function trendingTemplates(today: string, templates: readonly AdTemplate[] = adTemplates) {
  return templates
    .map((template) => ({ template, season: seasonInfo(template, today) }))
    .filter((item): item is { template: AdTemplate; season: SeasonInfo } =>
      Boolean(item.season?.trending),
    )
    .sort((a, b) => {
      const window = (item: typeof a) => Number(item.template.season?.kind === "window");
      return window(a) - window(b) || a.season.daysAway - b.season.daysAway;
    });
}

/** Always-useful templates that fill the home page when few festivals are coming up. */
export const evergreenPicks = ["new-launch", "limited-stock", "unboxing", "skincare-routine"];

/** The home page's template cards: what's trending, then evergreen picks. */
export function homeTemplates(today: string, count = 4) {
  const trending = trendingTemplates(today).map((item) => item.template);
  const rest = evergreenPicks
    .map((id) => adTemplates.find((template) => template.id === id))
    .filter(
      (template): template is AdTemplate => Boolean(template) && !trending.includes(template!),
    );
  return [...trending, ...rest].slice(0, count);
}

/**
 * What a template fills into a new create-ad draft (merged by readAdDraft, which checks every
 * value). The B-roll directions are not in the draft: the server reads them from the template.
 */
export function templateDraft(template: AdTemplate) {
  return {
    template: template.id,
    music: template.music,
    captionStyle: template.captionStyle,
    endCardText: template.endCardText,
    scriptSettings: {
      ...defaultScriptSettings,
      tone: template.tone,
      hookStyles: [...template.hookStyles],
      festival: template.festival,
      offer: template.offer ?? "",
    },
  };
}
