import { percentClassName } from "./lib/highlight";

/**
 * The colour class for a course card's progress percentage text.
 * A course more than half complete is highlighted; one at or below half is not.
 */
export function progressPercentClassName(progress: number): string {
  return percentClassName(progress);
}
