// Sample ads shown in the landing-page "video wall".
// To use real ads: put the MP4 (vertical 9:16, muted, short, ideally < 2 MB) and a
// poster image (first frame, JPG) in public/samples/, then update the paths below.
// The current files are generated placeholders labelled "Sample ad - replace me".

export type SampleAd = {
  id: string;
  /** Product shown in the ad (also used as the screen-reader label). */
  title: string;
  category: string;
  language: "English" | "Hindi" | "Hinglish";
  /** Path under /public, e.g. "/samples/sample-01.mp4". */
  video: string;
  /** Image shown while the video loads (and instead of it for reduced-motion users). */
  poster: string;
};

export const sampleAds: SampleAd[] = [
  {
    id: "sample-01",
    title: "Glow Serum",
    category: "Skincare",
    language: "Hinglish",
    video: "/samples/sample-01.mp4",
    poster: "/samples/sample-01.jpg",
  },
  {
    id: "sample-02",
    title: "Kurta Edit",
    category: "Fashion",
    language: "Hindi",
    video: "/samples/sample-02.mp4",
    poster: "/samples/sample-02.jpg",
  },
  {
    id: "sample-03",
    title: "Masala Chips",
    category: "Food",
    language: "English",
    video: "/samples/sample-03.mp4",
    poster: "/samples/sample-03.jpg",
  },
  {
    id: "sample-04",
    title: "Earbuds Pro",
    category: "Gadgets",
    language: "Hinglish",
    video: "/samples/sample-04.mp4",
    poster: "/samples/sample-04.jpg",
  },
  {
    id: "sample-05",
    title: "Diwali Gift Box",
    category: "Festival",
    language: "Hindi",
    video: "/samples/sample-05.mp4",
    poster: "/samples/sample-05.jpg",
  },
  {
    id: "sample-06",
    title: "Matte Lipstick",
    category: "Beauty",
    language: "English",
    video: "/samples/sample-06.mp4",
    poster: "/samples/sample-06.jpg",
  },
  {
    id: "sample-07",
    title: "Cold Coffee",
    category: "Food",
    language: "Hinglish",
    video: "/samples/sample-07.mp4",
    poster: "/samples/sample-07.jpg",
  },
  {
    id: "sample-08",
    title: "Smartwatch",
    category: "Gadgets",
    language: "English",
    video: "/samples/sample-08.mp4",
    poster: "/samples/sample-08.jpg",
  },
  {
    id: "sample-09",
    title: "Wedding Lehenga",
    category: "Fashion",
    language: "Hinglish",
    video: "/samples/sample-09.mp4",
    poster: "/samples/sample-09.jpg",
  },
];

export type AdLanguage = SampleAd["language"];

/**
 * The SAME ad in each language, for the "Speak your customer's language" section.
 * Replace with one real ad exported in English, Hindi and Hinglish.
 */
export const languageSamples: Record<AdLanguage, { video: string; poster: string }> = {
  English: { video: "/samples/lang-english.mp4", poster: "/samples/lang-english.jpg" },
  Hindi: { video: "/samples/lang-hindi.mp4", poster: "/samples/lang-hindi.jpg" },
  Hinglish: { video: "/samples/lang-hinglish.mp4", poster: "/samples/lang-hinglish.jpg" },
};
