import { describe, expect, it } from "vitest";
import { wizardShortcut } from "@/lib/shortcuts";

const press = (key: string, extra: Partial<KeyboardEvent> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  ...extra,
});
const free = { typing: false, singleKeys: true, steps: 7 };

describe("wizardShortcut", () => {
  it("knows the shortcuts with Ctrl or Cmd, also while typing", () => {
    const typing = { ...free, typing: true };
    expect(wizardShortcut(press("Enter", { ctrlKey: true }), typing)).toEqual({ type: "next" });
    expect(wizardShortcut(press("Enter", { metaKey: true }), typing)).toEqual({ type: "next" });
    expect(wizardShortcut(press("S", { ctrlKey: true }), typing)).toEqual({ type: "save" });
    expect(wizardShortcut(press("n", { ctrlKey: true }), free)).toBeNull();
  });

  it("uses single keys only outside fields and when they are on", () => {
    expect(wizardShortcut(press("n"), free)).toEqual({ type: "next" });
    expect(wizardShortcut(press("b"), free)).toEqual({ type: "back" });
    expect(wizardShortcut(press("?", { shiftKey: true }), free)).toEqual({ type: "help" });
    expect(wizardShortcut(press("n"), { ...free, typing: true })).toBeNull();
    expect(wizardShortcut(press("n"), { ...free, singleKeys: false })).toBeNull();
  });

  it("opens only steps that exist", () => {
    expect(wizardShortcut(press("7"), free)).toEqual({ type: "step", step: 7 });
    expect(wizardShortcut(press("8"), free)).toBeNull();
    expect(wizardShortcut(press("0"), free)).toBeNull();
  });

  it("ignores a key that is held down, so one press never skips several steps", () => {
    expect(wizardShortcut(press("Enter", { ctrlKey: true, repeat: true }), free)).toBeNull();
  });
});
