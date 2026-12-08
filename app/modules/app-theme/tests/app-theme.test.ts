import { describe, it, expect } from "vitest";
import { readAppTheme, watchAppTheme } from "../index";
import type { ObserveClass } from "../index";

function fakeRoot(classes: string[] = []) {
  const set = new Set(classes);
  let notify = () => {};
  let stopped = false;
  const observeClass: ObserveClass = (_root, onMutate) => {
    notify = onMutate;
    return () => {
      stopped = true;
    };
  };
  return {
    root: { classList: { contains: (token: string) => set.has(token) } },
    observeClass,
    setClass(token: string, on: boolean) {
      if (on) set.add(token);
      else set.delete(token);
      if (!stopped) notify();
    },
    isStopped: () => stopped,
  };
}

describe("readAppTheme", () => {
  it("is dark when the root has the dark class", () => {
    expect(readAppTheme(fakeRoot(["dark"]).root)).toBe("dark");
  });

  it("is light when the root has no dark class", () => {
    expect(readAppTheme(fakeRoot(["other"]).root)).toBe("light");
  });
});

describe("watchAppTheme", () => {
  it("reports the current theme at once", () => {
    const { root, observeClass } = fakeRoot(["dark"]);
    const seen: string[] = [];
    watchAppTheme(root, (t) => seen.push(t), observeClass);
    expect(seen).toEqual(["dark"]);
  });

  it("reports each change of theme, and only changes", () => {
    const r = fakeRoot();
    const seen: string[] = [];
    watchAppTheme(r.root, (t) => seen.push(t), r.observeClass);
    r.setClass("dark", true);
    r.setClass("unrelated", true);
    r.setClass("dark", false);
    expect(seen).toEqual(["light", "dark", "light"]);
  });

  it("stops reporting once stopped", () => {
    const r = fakeRoot();
    const seen: string[] = [];
    const stop = watchAppTheme(r.root, (t) => seen.push(t), r.observeClass);
    stop();
    r.setClass("dark", true);
    expect(r.isStopped()).toBe(true);
    expect(seen).toEqual(["light"]);
  });
});
