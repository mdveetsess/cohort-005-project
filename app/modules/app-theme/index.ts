import { useEffect, useState } from "react";
import {
  observeClassWithMutationObserver,
  readAppTheme as read,
  watchAppTheme as watch,
} from "./lib/watch";
import type { AppTheme, ObserveClass, ThemeRoot } from "./lib/watch";

export type { AppTheme, ObserveClass, ThemeRoot } from "./lib/watch";

/** The app's theme, as set by the `dark` class on the root element. */
export function readAppTheme(root: ThemeRoot): AppTheme {
  return read(root);
}

/**
 * Reports the root's theme now and again each time it changes. Returns a
 * function that stops watching.
 */
export function watchAppTheme(
  root: ThemeRoot,
  onChange: (theme: AppTheme) => void,
  observeClass: ObserveClass = observeClassWithMutationObserver
): () => void {
  return watch(root, onChange, observeClass);
}

/** The app's theme in a component; "light" until mounted in the browser. */
export function useAppTheme(): AppTheme {
  const [theme, setTheme] = useState<AppTheme>("light");
  useEffect(() => watchAppTheme(document.documentElement, setTheme), []);
  return theme;
}
