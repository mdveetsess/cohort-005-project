import { highlightAboveHalfClassName } from "./lib/highlight";

/** The colour class for a course card's progress percentage text. See ADR 0014. */
export function progressPercentClassName(progress: number): string {
  return highlightAboveHalfClassName(progress);
}
