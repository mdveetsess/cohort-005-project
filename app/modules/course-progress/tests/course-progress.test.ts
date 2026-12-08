import { describe, it, expect } from "vitest";
import { progressPercentClassName } from "../index";

describe("progressPercentClassName", () => {
  it("does not highlight a course at or below half complete", () => {
    expect(progressPercentClassName(1)).toBe("");
    expect(progressPercentClassName(49)).toBe("");
    expect(progressPercentClassName(50)).toBe("");
  });

  it("highlights a course more than half complete", () => {
    expect(progressPercentClassName(51)).toBe("text-chart-4");
    expect(progressPercentClassName(89)).toBe("text-chart-4");
  });

  it("keeps the highlight on a finished course", () => {
    expect(progressPercentClassName(100)).toBe("text-chart-4");
  });
});
