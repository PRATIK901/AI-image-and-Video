import { describe, expect, it } from "vitest";
import { hookKey, unusedHooks } from "./variations";

describe("unusedHooks", () => {
  it("leaves out hooks that are ads already, empty ones and repeats", () => {
    const hooks = [
      { style: "problem-solution" as const, text: "Dry skin?" },
      { style: "unboxing" as const, text: "Look what came today" },
      { style: "unboxing" as const, text: "  " },
      { style: "unboxing" as const, text: "look  what came TODAY" },
      { style: "problem-solution" as const, text: "Tired of sticky serums?" },
    ];
    expect(unusedHooks(hooks, ["dry skin?", null]).map((hook) => hook.text)).toEqual([
      "Look what came today",
      "Tired of sticky serums?",
    ]);
    expect(hookKey("  Dry   Skin? ")).toBe("dry skin?");
  });
});
