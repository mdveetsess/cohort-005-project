import { describe, it, expect } from "vitest";
import { progressPercentClassName } from "../index";

const YELLOW = "text-yellow-600 dark:text-yellow-400";

describe("progressPercentClassName", () => {
  it("does not highlight a course at or below half complete", () => {
    expect(progressPercentClassName(1)).toBe("");
    expect(progressPercentClassName(49)).toBe("");
    expect(progressPercentClassName(50)).toBe("");
  });

  it("highlights a course more than half complete", () => {
    expect(progressPercentClassName(51)).toBe(YELLOW);
    expect(progressPercentClassName(89)).toBe(YELLOW);
  });

  it("keeps the highlight on a finished course", () => {
    expect(progressPercentClassName(100)).toBe(YELLOW);
  });
});
