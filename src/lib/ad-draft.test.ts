import { describe, expect, it } from "vitest";
import {
  adOrder,
  draftProblems,
  firstUnfinishedStep,
  readAdDraft,
  selectedHooks,
} from "./ad-draft";

const PRODUCT = "00000000-0000-4000-8000-000000000081";
const PRESENTER = "00000000-0000-4000-8000-0000000000f1";
const VOICE = "00000000-0000-4000-8000-0000000000a1";

const script = {
  language: "hinglish",
  hooks: [
    { style: "pov", text: "POV: finally ek serum jo sticky nahi hai." },
    { style: "three-reasons", text: "3 reasons yeh serum mere shelf pe hai." },
    { style: "unboxing", text: "  " },
  ],
  selected: [1, 0, 1],
  body: "Light hai, jaldi absorb hota hai.",
  cta: "Shop now pe tap karo.",
};

const complete = {
  step: 7,
  productId: PRODUCT,
  language: "hinglish",
  script,
  presenterId: PRESENTER,
  voiceId: VOICE,
  tier: "hd",
};

describe("readAdDraft", () => {
  it("fills every default for a new draft", () => {
    expect(readAdDraft({})).toMatchObject({
      version: 1,
      step: 1,
      productId: null,
      language: "en",
      script: null,
      speed: 1,
      tier: "standard",
      broll: true,
      captionStyle: "bold-pop",
      music: "upbeat",
      endCard: true,
      formats: ["9:16"],
      scriptSettings: { duration: 20, tone: "fun" },
    });
    expect(readAdDraft(null).step).toBe(1);
  });

  it("keeps good values, repairs bad ones and tidies lists", () => {
    const draft = readAdDraft({
      ...complete,
      speed: 2,
      tier: "ultra",
      formats: ["1:1", "9:16", "1:1"],
      captionStyle: "comic-sans",
      step: 42,
      productId: "not-an-id",
    });
    expect(draft.speed).toBe(1.15);
    expect(draft.tier).toBe("standard");
    expect(draft.formats).toEqual(["9:16", "1:1"]); // in the usual order, once each
    expect(draft.captionStyle).toBe("bold-pop");
    expect(draft.step).toBe(1);
    expect(draft.productId).toBeNull();
    expect(draft.script?.selected).toEqual([1, 0]);
  });
});

describe("draftProblems", () => {
  it("lists what each step still needs", () => {
    expect(draftProblems(readAdDraft({}))).toEqual({
      product: "Pick a product, or add one.",
      script: "Write the script first.",
      presenter: "Pick a presenter.",
      voice: "Pick a voice.",
    });
    expect(firstUnfinishedStep(readAdDraft({}))).toBe(1);
  });

  it("is empty for a complete draft", () => {
    expect(draftProblems(readAdDraft(complete))).toEqual({});
    expect(firstUnfinishedStep(readAdDraft(complete))).toBeNull();
  });

  it("asks to rewrite a script in another language, and for at least one hook", () => {
    expect(draftProblems(readAdDraft({ ...complete, language: "hi" })).script).toBe(
      "Your script is in Hinglish. Write it again in Hindi.",
    );
    expect(
      draftProblems(readAdDraft({ ...complete, script: { ...script, selected: [2] } })).script,
    ).toBe("Tick at least one hook.");
    expect(
      draftProblems(readAdDraft({ ...complete, script: { ...script, cta: " " } })).script,
    ).toBe("The body and the call to action can't be empty.");
  });
});

describe("selectedHooks / adOrder", () => {
  it("uses the ticked, non-empty hooks in order", () => {
    const draft = readAdDraft({ ...complete, script: { ...script, selected: [1, 2, 0] } });
    expect(selectedHooks(draft.script).map((hook) => hook.style)).toEqual(["three-reasons", "pov"]);
  });

  it("prices one ad with its extra hooks in the draft's language", () => {
    expect(adOrder(readAdDraft(complete))).toEqual({
      tier: "hd",
      variations: 1,
      extraHooks: 1,
      languages: ["hinglish"],
    });
    expect(adOrder(readAdDraft({})).extraHooks).toBe(0);
  });
});
