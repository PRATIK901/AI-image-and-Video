// AI presenter library: the tags every presenter has, used by the filters on /app/presenters
// and by scripts/generate-presenters.ts. The database checks the same values
// (supabase/migrations/…_presenter_library.sql): change both together (new migration).
// No "@/" imports here: the generator script (plain Node) imports this file too.

export const presenterGenders = [
  { id: "female", label: "Women" },
  { id: "male", label: "Men" },
] as const;

export const presenterAgeRanges = [
  { id: "20s", label: "20s", min: 20, max: 29 },
  { id: "30s", label: "30s", min: 30, max: 39 },
  { id: "40s", label: "40s", min: 40, max: 49 },
  { id: "50s", label: "50s", min: 50, max: 59 },
] as const;

export const presenterRegions = [
  { id: "india", label: "Indian" },
  { id: "global", label: "Global" },
] as const;

/** Where the presenter is filmed. `scene` describes it for the image model. */
export const presenterSettings = [
  {
    id: "casual_selfie",
    label: "Selfie",
    scene:
      "a casual handheld smartphone selfie at home in a bright, lived-in living room, phone held at arm's length",
  },
  {
    id: "studio",
    label: "Studio",
    scene: "a clean photo studio with a soft plain light-grey backdrop and soft key light",
  },
  {
    id: "kitchen",
    label: "Kitchen",
    scene: "a bright, tidy home kitchen with plants and a few jars softly blurred behind",
  },
  {
    id: "gym",
    label: "Gym",
    scene: "a modern gym with equipment softly blurred behind, after a workout",
  },
  {
    id: "office",
    label: "Office",
    scene: "a modern, airy office with desks and plants softly blurred behind",
  },
  {
    id: "outdoor",
    label: "Outdoor",
    scene: "outdoors on a green city street or park in soft daylight, background softly blurred",
  },
] as const;

export const presenterVibes = [
  "friendly",
  "energetic",
  "calm",
  "premium",
  "professional",
  "fun",
  "sporty",
  "homely",
] as const;

/** Ad languages a presenter suits (values of the database's ad_language). */
export const presenterLanguages = [
  { id: "english", label: "English" },
  { id: "hindi", label: "Hindi" },
  { id: "hinglish", label: "Hinglish" },
] as const;

export type PresenterGender = (typeof presenterGenders)[number]["id"];
export type PresenterAgeRange = (typeof presenterAgeRanges)[number]["id"];
export type PresenterRegion = (typeof presenterRegions)[number]["id"];
export type PresenterSetting = (typeof presenterSettings)[number]["id"];
export type PresenterVibe = (typeof presenterVibes)[number];
export type PresenterLanguage = (typeof presenterLanguages)[number]["id"];

/** The age group of an age in years ("20s" … "50s"). */
export function ageRangeOf(age: number): PresenterAgeRange {
  const range = presenterAgeRanges.find((item) => age >= item.min && age <= item.max);
  if (!range) throw new RangeError(`No age range for ${age}.`);
  return range.id;
}

/** Label of a tag value, e.g. labelOf(presenterSettings, "casual_selfie") → "Selfie". */
export const labelOf = (list: readonly { id: string; label: string }[], id: string | null) =>
  list.find((item) => item.id === id)?.label ?? id ?? "";
