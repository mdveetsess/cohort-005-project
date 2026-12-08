import { useSyncExternalStore } from "react";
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

function subscribeToDocumentTheme(onStoreChange: () => void): () => void {
  return watchAppTheme(document.documentElement, onStoreChange);
}

function readDocumentTheme(): AppTheme {
  return readAppTheme(document.documentElement);
}

function readServerTheme(): AppTheme {
  return "light";
}

/**
 * The app's theme in a component: read from the document on the first client
 * render, so a toast fired while the page mounts is already themed.
 */
export function useAppTheme(): AppTheme {
  return useSyncExternalStore(
    subscribeToDocumentTheme,
    readDocumentTheme,
    readServerTheme
  );
}
