/**
 * PROTOTYPE, THROWAWAY. Question: how should in-app Notifications look and
 * behave in Cadence? (wayfinder ticket "Prototype: Inbox UI shape").
 *
 * Vendor-independent: fake data, in-memory only, no Knock, no DB.
 * Variants (switch with ?variant=A|B|C):
 *   A - Bell dropdown in the sidebar header, numeric badge
 *   B - "Inbox" sidebar item + full inbox page, count pill, All/Unread tabs
 *   C - Right-hand drawer, dot badge, opening it counts as "seen"
 */
import { useSyncExternalStore } from "react";

export type NotificationType =
  | "refund-approved"
  | "refund-declined"
  | "refund-requested"
  | "student-enrolled"
  | "seat-claimed"
  | "course-published";

export interface FakeNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  time: string;
  group: "Today" | "Yesterday" | "Earlier";
  read: boolean;
}

export type Variant = "A" | "B" | "C";
export const VARIANTS: Variant[] = ["A", "B", "C"];
export const VARIANT_NAMES: Record<Variant, string> = {
  A: "Bell dropdown",
  B: "Inbox page",
  C: "Drawer",
};

interface State {
  seedKey: string;
  items: FakeNotification[];
  variant: Variant;
  /** Variant C only: ids that were unread when the drawer opened. */
  highlighted: string[];
}

let state: State = { seedKey: "", items: [], variant: "A", highlighted: [] };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useProtoState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );
}

// ---- fake data, per the catalogue: six types, each to one role --------------

function n(
  id: string,
  type: NotificationType,
  title: string,
  body: string,
  href: string,
  time: string,
  group: FakeNotification["group"],
  read = false
): FakeNotification {
  return { id, type, title, body, href, time, group, read };
}

function buildFake(role: string, isTeamAdmin: boolean): FakeNotification[] {
  const items: FakeNotification[] = [];
  if (role === "student") {
    items.push(
      n("s1", "refund-approved", "Your refund request was approved", "Your refund for \"Advanced TypeScript Patterns\" has been approved.", "/dashboard", "12m ago", "Today"),
      n("s2", "course-published", "New course from Sarah Chen", "\"Testing React Apps\" is now available.", "/courses", "3h ago", "Today"),
      n("s3", "refund-declined", "Your refund request was declined", "\"Intro to Docker\" has more than 2 hours watched.", "/dashboard", "Yesterday", "Yesterday"),
      n("s4", "course-published", "New course from Sarah Chen", "\"Node Performance Deep Dive\" is now available.", "/courses", "4d ago", "Earlier", true),
      n("s5", "refund-approved", "Your refund request was approved", "Your refund for \"CSS Layout Mastery\" has been approved.", "/dashboard", "1w ago", "Earlier", true)
    );
  }
  if (role === "instructor") {
    items.push(
      n("i1", "student-enrolled", "New student enrolled", "Alex Rivera joined \"Advanced TypeScript Patterns\".", "/instructor", "5m ago", "Today"),
      n("i2", "student-enrolled", "New student enrolled", "Priya Patel joined \"Advanced TypeScript Patterns\".", "/instructor", "1h ago", "Today"),
      n("i3", "student-enrolled", "New student enrolled", "Sam Okafor joined \"Testing React Apps\".", "/instructor", "Yesterday", "Yesterday"),
      n("i4", "student-enrolled", "New student enrolled", "Mia Johansson joined \"Testing React Apps\".", "/instructor", "3d ago", "Earlier", true)
    );
  }
  if (role === "admin") {
    items.push(
      n("a1", "refund-requested", "New refund request", "Alex Rivera asked to refund \"Intro to Docker\".", "/admin/courses", "8m ago", "Today"),
      n("a2", "refund-requested", "New refund request", "Priya Patel asked to refund \"CSS Layout Mastery\".", "/admin/courses", "2h ago", "Today"),
      n("a3", "refund-requested", "New refund request", "Sam Okafor asked to refund \"Testing React Apps\".", "/admin/courses", "Yesterday", "Yesterday", true)
    );
  }
  if (isTeamAdmin) {
    items.push(
      n("t1", "seat-claimed", "Team seat claimed", "Jordan Lee claimed a seat on \"Acme Corp\".", "/team", "20m ago", "Today"),
      n("t2", "seat-claimed", "Team seat claimed", "Riley Park claimed a seat on \"Acme Corp\".", "/team", "2d ago", "Earlier", true)
    );
  }
  return items;
}

/** Called during render; re-seeds when the dev user changes. Does not emit. */
export function ensureSeed(role: string, isTeamAdmin: boolean) {
  const key = `${role}:${isTeamAdmin}`;
  if (state.seedKey === key) return;
  state = { ...state, seedKey: key, items: buildFake(role, isTeamAdmin), highlighted: [] };
}

export function resetFake() {
  const [role, team] = state.seedKey.split(":");
  set({ items: buildFake(role, team === "true"), highlighted: [] });
}

// ---- actions ----------------------------------------------------------------

export function unreadCount() {
  return state.items.filter((i) => !i.read).length;
}

export function markRead(id: string, read = true) {
  set({ items: state.items.map((i) => (i.id === id ? { ...i, read } : i)) });
}

export function markAllRead() {
  set({ items: state.items.map((i) => ({ ...i, read: true })) });
}

export function setVariant(v: Variant) {
  set({ variant: v });
}

/** Variant C: opening the drawer marks everything seen but keeps highlights. */
export function openDrawerSeen() {
  const unread = state.items.filter((i) => !i.read).map((i) => i.id);
  set({ highlighted: unread, items: state.items.map((i) => ({ ...i, read: true })) });
}

export function closeDrawerSeen() {
  set({ highlighted: [] });
}
