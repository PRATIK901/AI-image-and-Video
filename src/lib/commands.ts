// Finding things in the command palette. Pure: used by the palette and tested.

export type Searchable = { label: string; keywords?: string };

const words = (text: string) => text.toLowerCase().trim().split(/\s+/).filter(Boolean);

/**
 * How well an item fits what was typed: 0 = not at all. Every typed word must start a word of
 * the label or of the keywords (or be inside the label); hits in the label count more.
 */
export function matchScore(item: Searchable, query: string): number {
  const typed = words(query);
  if (typed.length === 0) return 1;
  const label = item.label.toLowerCase();
  const labelWords = words(item.label);
  const keywords = words(item.keywords ?? "");

  let score = label.startsWith(typed.join(" ")) ? 4 : 0;
  for (const word of typed) {
    if (labelWords.some((part) => part.startsWith(word))) score += 3;
    else if (keywords.some((part) => part.startsWith(word))) score += 2;
    else if (word.length > 2 && label.includes(word)) score += 1;
    else return 0;
  }
  return score;
}

/** The items that fit, best first (same score: in their own order). */
export function findMatches<T extends Searchable>(items: readonly T[], query: string): T[] {
  return items
    .map((item, index) => ({ item, index, score: matchScore(item, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}
