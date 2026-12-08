export type AppTheme = "light" | "dark";

export type ThemeRoot = {
  classList: { contains(token: string): boolean };
};

/** Starts watching the root's class attribute; returns a function that stops. */
export type ObserveClass = (
  root: ThemeRoot,
  onMutate: () => void
) => () => void;

export function readAppTheme(root: ThemeRoot): AppTheme {
  return root.classList.contains("dark") ? "dark" : "light";
}

export function watchAppTheme(
  root: ThemeRoot,
  onChange: (theme: AppTheme) => void,
  observeClass: ObserveClass
): () => void {
  let current = readAppTheme(root);
  onChange(current);
  return observeClass(root, () => {
    const next = readAppTheme(root);
    if (next === current) return;
    current = next;
    onChange(next);
  });
}

export const observeClassWithMutationObserver: ObserveClass = (
  root,
  onMutate
) => {
  const observer = new MutationObserver(onMutate);
  observer.observe(root as unknown as Node, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
};
