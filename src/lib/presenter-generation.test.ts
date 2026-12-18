import { describe, expect, it } from "vitest";
import { presenterSettings, presenterVibes } from "@config/presenters";
import { presenterRoster } from "../../scripts/presenter-roster";
import {
  extensionFor,
  idleVideoCostUsd,
  idleVideoInput,
  pickPresenters,
  planGeneration,
  presenterImageInput,
  presenterImagePrompt,
  presenterRow,
} from "./presenter-generation";

const meera = presenterRoster.find((spec) => spec.slug === "meera")!;
const mei = presenterRoster.find((spec) => spec.slug === "mei")!;

describe("presenter roster", () => {
  it("has 40 invented presenters with unique slugs", () => {
    expect(presenterRoster).toHaveLength(40);
    expect(new Set(presenterRoster.map((spec) => spec.slug)).size).toBe(40);
    for (const spec of presenterRoster) expect(spec.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("mixes Indian and global, women and men, ages 20–55 and every setting", () => {
    const count = (test: (spec: (typeof presenterRoster)[number]) => boolean) =>
      presenterRoster.filter(test).length;
    expect(count((spec) => spec.region === "india")).toBeGreaterThanOrEqual(20);
    expect(count((spec) => spec.region === "global")).toBeGreaterThanOrEqual(10);
    for (const region of ["india", "global"]) {
      expect(count((spec) => spec.region === region && spec.gender === "female")).toBeGreaterThan(
        3,
      );
      expect(count((spec) => spec.region === region && spec.gender === "male")).toBeGreaterThan(3);
    }
    for (const spec of presenterRoster) {
      expect(spec.age, spec.slug).toBeGreaterThanOrEqual(20);
      expect(spec.age, spec.slug).toBeLessThanOrEqual(55);
    }
    for (const setting of presenterSettings) {
      expect(
        count((spec) => spec.setting === setting.id),
        setting.id,
      ).toBeGreaterThanOrEqual(5);
    }
  });

  it("only uses tag values the database accepts", () => {
    for (const spec of presenterRoster) {
      expect(spec.vibe.length, spec.slug).toBeGreaterThan(0);
      expect(spec.vibe.length, spec.slug).toBeLessThanOrEqual(4);
      for (const vibe of spec.vibe) expect(presenterVibes).toContain(vibe);
      expect(spec.ethnicity.length, spec.slug).toBeLessThanOrEqual(60);
    }
  });
});

describe("presenterImagePrompt", () => {
  it("asks for an invented, non-famous person, 9:16, facing the camera with the mouth closed", () => {
    const prompt = presenterImagePrompt(meera);
    expect(prompt).toMatch(/vertical 9:16 portrait/);
    expect(prompt).toMatch(/fictional, invented person who does not exist/);
    expect(prompt).toMatch(/26-year-old South Indian woman/);
    expect(prompt).toMatch(/must NOT resemble any celebrity, actor, influencer/);
    expect(prompt).toMatch(/looking straight into the camera lens, mouth gently closed/);
    expect(prompt).toMatch(/Natural lighting/);
    expect(prompt).toMatch(/home kitchen/); // the setting's scene
    expect(prompt.length).toBeLessThanOrEqual(4000); // database limit
  });

  it("sends the 9:16 preset with the safety checker on", () => {
    expect(presenterImageInput(mei)).toMatchObject({
      image_size: "portrait_16_9",
      num_images: 1,
      enable_safety_checker: true,
    });
  });
});

describe("idleVideoInput", () => {
  it("asks for a ~4 s, 480p, 9:16 clip that doesn't talk", () => {
    const input = idleVideoInput("https://cdn.example.com/presenters/meera/portrait.png");
    expect(input).toMatchObject({
      image_url: "https://cdn.example.com/presenters/meera/portrait.png",
      resolution: "480p",
      aspect_ratio: "9:16",
      num_frames: 97,
      frame_rate: 24,
      enable_detail_pass: false,
    });
    expect(input.prompt).toMatch(/mouth closed\. Not talking/);
    expect(input.negative_prompt).toMatch(/talking/);
    expect(idleVideoCostUsd).toBeCloseTo(0.0808, 4);
  });
});

describe("presenterRow", () => {
  it("turns a roster entry into tags for the database", () => {
    expect(presenterRow(meera, 0)).toMatchObject({
      slug: "meera",
      name: "Meera",
      gender: "female",
      age_range: "20s",
      region: "india",
      setting: "kitchen",
      vibe: ["friendly", "homely"],
      languages: ["english", "hindi", "hinglish"],
      is_ai_generated: true,
    });
    expect(presenterRow(mei, 10).languages).toEqual(["english"]);
  });
});

describe("planGeneration", () => {
  const roster = [meera, mei];

  it("makes portraits only for new presenters, and clips only with --videos", () => {
    const existing = [{ slug: "meera", source_image_key: "a.png", preview_video_key: null }];
    expect(planGeneration(roster, existing, { videos: false, force: false })).toEqual({
      images: [mei],
      videos: [],
      costUsd: 0.04,
    });
    const withVideos = planGeneration(roster, existing, { videos: true, force: false });
    expect(withVideos.videos).toEqual([meera, mei]);
    expect(withVideos.costUsd).toBe(0.2); // 0.04 + 2 × 0.0808
  });

  it("skips what is done, and remakes everything with --force", () => {
    const done = roster.map((spec) => ({
      slug: spec.slug,
      source_image_key: "a.png",
      preview_video_key: "a.mp4",
    }));
    expect(planGeneration(roster, done, { videos: true, force: false }).costUsd).toBe(0);
    const forced = planGeneration(roster, done, { videos: true, force: true });
    expect(forced.images).toHaveLength(2);
    expect(forced.videos).toHaveLength(2); // a new face needs a new clip
  });

  it("costs about $4.83 for the whole library with clips", () => {
    expect(planGeneration(presenterRoster, [], { videos: true, force: false }).costUsd).toBe(4.83);
  });
});

describe("pickPresenters / extensionFor", () => {
  it("picks by slug and refuses unknown ones", () => {
    expect(pickPresenters(presenterRoster, ["mei", "meera"]).map((spec) => spec.slug)).toEqual([
      "meera",
      "mei",
    ]);
    expect(pickPresenters(presenterRoster, null)).toHaveLength(40);
    expect(() => pickPresenters(presenterRoster, ["nobody"])).toThrow("Not in the roster: nobody");
  });

  it("names files by their type", () => {
    expect(extensionFor("image/jpeg", "png")).toBe("jpg");
    expect(extensionFor("video/mp4; charset=binary", "mp4")).toBe("mp4");
    expect(extensionFor(null, "png")).toBe("png");
    expect(extensionFor("application/octet-stream", "mp4")).toBe("mp4");
  });
});
