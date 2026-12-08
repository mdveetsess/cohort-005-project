const HIGHLIGHT_ABOVE_PERCENT = 50;
const HIGHLIGHT_CLASS_NAME = "text-chart-4";

export function percentClassName(progress: number): string {
  return progress > HIGHLIGHT_ABOVE_PERCENT ? HIGHLIGHT_CLASS_NAME : "";
}
