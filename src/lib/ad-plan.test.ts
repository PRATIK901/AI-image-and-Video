import { describe, expect, it } from "vitest";
import {
  creditsPerStep,
  dependencyOf,
  isLipsyncStep,
  isOptionalStep,
  latestJobs,
  modelCostUsd,
  planSteps,
  planTranslationSteps,
  readTranslationStep,
  secondsLeft,
  splitCredits,
  stepsForVariant,
  type TimelineJob,
  translationSteps,
  variantTimeline,
} from "./ad-plan";

const MAIN = "main";
const HOOK2 = "hook2";

describe("planSteps", () => {
  it("makes the body and B-roll once, and a voice + presenter clip per hook", () => {
    const steps = planSteps([MAIN, HOOK2], 2);
    expect(steps.map((item) => item.step)).toEqual([
      "body:voice",
      "body:avatar",
      "broll:1",
      "broll:2",
      "hook:main:voice",
      "hook:main:avatar",
      "hook:hook2:voice",
      "hook:hook2:avatar",
    ]);
    expect(steps.find((item) => item.step === "hook:hook2:avatar")).toMatchObject({
      kind: "avatar",
      variantId: HOOK2,
      dependsOn: "hook:hook2:voice",
    });
    expect(steps.find((item) => item.step === "broll:1")?.variantId).toBeNull();
  });

  it("knows each step's dependency and an ad's steps", () => {
    expect(dependencyOf("body:avatar")).toBe("body:voice");
    expect(dependencyOf("hook:abc:avatar")).toBe("hook:abc:voice");
    expect(dependencyOf("broll:1")).toBeNull();
    expect(stepsForVariant(HOOK2, 0)).toEqual([
      "body:voice",
      "body:avatar",
      "hook:hook2:voice",
      "hook:hook2:avatar",
    ]);
  });

  it("adds an optional speech-to-text step after each voice-over when asked", () => {
    const steps = planSteps([MAIN], 0, true);
    expect(steps.map((item) => item.step)).toEqual([
      "body:voice",
      "body:avatar",
      "body:words",
      "hook:main:voice",
      "hook:main:avatar",
      "hook:main:words",
    ]);
    expect(steps.find((item) => item.step === "body:words")).toMatchObject({
      kind: "words",
      variantId: null,
      dependsOn: "body:voice",
    });
    expect(dependencyOf("body:words")).toBe("body:voice");
    expect(dependencyOf("hook:abc:words")).toBe("hook:abc:voice");
    expect(isOptionalStep("hook:abc:words")).toBe(true);
    expect(isOptionalStep("hook:abc:avatar")).toBe(false);
    expect(stepsForVariant(MAIN, 0, true)).toContain("hook:main:words");
  });
});

describe("splitCredits / creditsPerStep", () => {
  it("splits in whole credits that add up exactly", () => {
    expect(splitCredits(200, [1, 1, 1])).toEqual([67, 67, 66]);
    expect(splitCredits(50, [0.02, 0.1])).toEqual([8, 42]);
    expect(splitCredits(10, [0, 0])).toEqual([5, 5]);
    expect(splitCredits(0, [3, 1])).toEqual([0, 0]);
  });

  it("gives the main ad's price to the shared steps + main hook, the hook price to each variation", () => {
    const steps = planSteps([MAIN, HOOK2], 2);
    const costs = Object.fromEntries(
      steps.map((item) => [item.step, item.kind === "voice" ? 0.01 : 0.4]),
    );
    const credits = creditsPerStep({
      steps,
      mainVariantId: MAIN,
      adCredits: 200,
      hookCredits: 50,
      costs,
    });
    const sum = (filter: (step: string) => boolean) =>
      Object.entries(credits)
        .filter(([step]) => filter(step))
        .reduce((acc, [, value]) => acc + value, 0);
    expect(sum((step) => !step.startsWith("hook:hook2"))).toBe(200);
    expect(sum((step) => step.startsWith("hook:hook2"))).toBe(50);
    expect(credits["hook:hook2:avatar"]).toBeGreaterThan(credits["hook:hook2:voice"]);
  });

  it("works out a model's cost", () => {
    expect(modelCostUsd({ cost_usd_per_unit: 0.06, unit_size: 1000 }, 500)).toBeCloseTo(0.03);
    expect(modelCostUsd({ cost_usd_per_unit: 0.02, unit_size: 1 }, 20)).toBeCloseTo(0.4);
  });
});

const job = (
  step: string,
  status: TimelineJob["status"],
  extra: Partial<TimelineJob> = {},
): TimelineJob => ({
  step,
  status,
  waiting: false,
  created_at: "2026-12-18T10:00:00Z",
  started_at: status === "queued" ? null : "2026-12-18T10:00:00Z",
  ...extra,
});

describe("variantTimeline", () => {
  it("shows each stage's state", () => {
    const stages = variantTimeline({
      variantId: MAIN,
      jobs: [
        job("body:voice", "succeeded"),
        job("hook:main:voice", "succeeded"),
        job("body:avatar", "running"),
        job("hook:main:avatar", "queued", { waiting: true }),
        job("broll:1", "succeeded"),
        job("broll:2", "running"),
      ],
      renders: [],
      brollClips: 2,
    });
    expect(stages.map((stage) => [stage.id, stage.state])).toEqual([
      ["voice", "done"],
      ["presenter", "running"],
      ["broll", "running"],
      ["assembly", "waiting"],
    ]);
  });

  it("uses only the newest job of a step (a retry), and shows failures and B-roll off", () => {
    const stages = variantTimeline({
      variantId: MAIN,
      jobs: [
        job("body:voice", "failed", { created_at: "2026-12-18T10:00:00Z" }),
        job("body:voice", "running", { created_at: "2026-12-18T10:05:00Z" }),
        job("hook:main:voice", "failed"),
      ],
      renders: [],
      brollClips: 0,
    });
    expect(stages[0].state).toBe("failed");
    expect(stages[2].state).toBe("off");
    expect(
      latestJobs([
        job("a", "failed"),
        job("a", "running", { created_at: "2026-12-19T00:00:00Z" }),
      ]).get("a")?.status,
    ).toBe("running");
  });

  it("shows assembly from the render tasks", () => {
    const stages = variantTimeline({
      variantId: MAIN,
      jobs: [],
      renders: [
        { status: "succeeded", created_at: "x", started_at: "2026-12-18T10:00:00Z" },
        { status: "running", created_at: "x", started_at: "2026-12-18T10:01:00Z" },
      ],
      brollClips: 0,
    });
    expect(stages[3]).toMatchObject({ state: "running", startedAt: "2026-12-18T10:00:00Z" });
  });
});

describe("secondsLeft", () => {
  const now = new Date("2026-12-18T10:01:00Z").getTime();
  it("adds voice + presenter (or B-roll if longer) + assembly", () => {
    const stages = variantTimeline({ variantId: MAIN, jobs: [], renders: [], brollClips: 2 });
    expect(secondsLeft(stages, "standard", now)).toBe(20 + 180 + 90);
  });

  it("counts down running stages, is 0 when done and null after a failure", () => {
    const running = variantTimeline({
      variantId: MAIN,
      jobs: [
        job("body:voice", "succeeded"),
        job("hook:main:voice", "succeeded"),
        job("body:avatar", "running"),
        job("hook:main:avatar", "running"),
      ],
      renders: [],
      brollClips: 0,
    });
    expect(secondsLeft(running, "premium", now)).toBe(360 - 60 + 90);
    const done = running.map((stage) => ({ ...stage, state: "done" as const }));
    expect(secondsLeft(done, "hd", now)).toBe(0);
    expect(secondsLeft([{ ...running[0], state: "failed" }], "hd", now)).toBeNull();
  });
});

describe("translation steps", () => {
  const T = "tr1";

  it("plans both voice-overs, their timings and each lip-sync piece", () => {
    expect(planTranslationSteps(T, { hook: 1, body: 2 }, true)).toEqual([
      { step: "tr:tr1:hook:voice", kind: "voice", variantId: T, dependsOn: null },
      { step: "tr:tr1:hook:words", kind: "words", variantId: T, dependsOn: "tr:tr1:hook:voice" },
      { step: "tr:tr1:hook:lipsync:1", kind: "lipsync", variantId: T, dependsOn: null },
      { step: "tr:tr1:body:voice", kind: "voice", variantId: T, dependsOn: null },
      { step: "tr:tr1:body:words", kind: "words", variantId: T, dependsOn: "tr:tr1:body:voice" },
      { step: "tr:tr1:body:lipsync:1", kind: "lipsync", variantId: T, dependsOn: null },
      { step: "tr:tr1:body:lipsync:2", kind: "lipsync", variantId: T, dependsOn: null },
    ]);
    expect(readTranslationStep("tr:tr1:body:lipsync:2")).toEqual({
      variantId: T,
      part: "body",
      kind: "lipsync",
      index: 2,
    });
    expect(readTranslationStep("hook:tr1:voice")).toBeNull();
    // lip-sync waits for the worker's cut, not for a job; words wait for their voice-over
    expect(dependencyOf(translationSteps.lipsync(T, "hook", 1))).toBeNull();
    expect(dependencyOf(translationSteps.words(T, "body"))).toBe("tr:tr1:body:voice");
    expect(isLipsyncStep("tr:tr1:hook:lipsync:1")).toBe(true);
    expect(isOptionalStep("tr:tr1:hook:words")).toBe(true);
  });

  it("shows the cut + lip-sync as the presenter stage of a translation", () => {
    const at = "2026-12-19T10:00:00Z";
    const done = (step: string): TimelineJob => ({
      step,
      status: "succeeded",
      waiting: false,
      created_at: at,
      started_at: at,
    });
    const jobs = [
      done("tr:tr1:hook:voice"),
      done("tr:tr1:body:voice"),
      { ...done("tr:tr1:hook:lipsync:1"), status: "queued" as const, waiting: true },
      done("broll:1"),
    ];
    const prep = {
      kind: "lipsync_prep",
      status: "running" as const,
      created_at: at,
      started_at: at,
    };
    const stages = variantTimeline({
      variantId: T,
      jobs,
      renders: [prep],
      brollClips: 1,
      translation: true,
    });
    expect(stages.map((stage) => [stage.label, stage.state])).toEqual([
      ["Voice", "done"],
      ["Lip-sync", "running"],
      ["B-roll", "done"],
      ["Assembly", "waiting"],
    ]);
    // about 13 min of lip-sync (fal: ~12 min a request), then the assembly
    const left = secondsLeft(stages, "standard", new Date(at).getTime(), true);
    expect(left).toBe(780 + 90);
  });
});
