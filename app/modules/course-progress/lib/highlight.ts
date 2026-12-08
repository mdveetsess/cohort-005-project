const HIGHLIGHT_ABOVE_PERCENT = 50;
const HIGHLIGHT_CLASS_NAME = "text-yellow-600 dark:text-yellow-400";

export function highlightAboveHalfClassName(progress: number): string {
  return progress > HIGHLIGHT_ABOVE_PERCENT ? HIGHLIGHT_CLASS_NAME : "";
}
