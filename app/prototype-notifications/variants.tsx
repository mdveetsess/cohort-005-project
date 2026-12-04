/**
 * PROTOTYPE, THROWAWAY. See store.ts for the question being answered.
 * Three radically different shapes for in-app Notifications, mounted in the
 * real app layout via slots (header, nav, overlay) on every page.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router";
import {
  Bell,
  CheckCheck,
  CircleCheck,
  CircleX,
  Inbox,
  ReceiptText,
  Sparkles,
  Ticket,
  UserPlus,
  X,
} from "lucide-react";
import { cn } from "~/lib/utils";
import {
  VARIANTS,
  VARIANT_NAMES,
  closeDrawerSeen,
  ensureSeed,
  markAllRead,
  markRead,
  openDrawerSeen,
  resetFake,
  setVariant,
  useProtoState,
  type FakeNotification,
  type NotificationType,
  type Variant,
} from "./store";

const TYPE_ICON: Record<NotificationType, ReactNode> = {
  "refund-approved": <CircleCheck className="size-4 text-green-600" />,
  "refund-declined": <CircleX className="size-4 text-red-600" />,
  "refund-requested": <ReceiptText className="size-4 text-amber-600" />,
  "student-enrolled": <UserPlus className="size-4 text-blue-600" />,
  "seat-claimed": <Ticket className="size-4 text-violet-600" />,
  "course-published": <Sparkles className="size-4 text-pink-600" />,
};

function useUnread() {
  const { items } = useProtoState();
  return items.filter((i) => !i.read).length;
}

// =============================================================================
// Variant A: bell dropdown, in the sidebar header, numeric badge
// =============================================================================

function BellDropdown() {
  const { items } = useProtoState();
  const unread = useUnread();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative ml-auto">
      <button
        onClick={() => setOpen((o) => !o)}
        title="Notifications"
        className="relative rounded-md p-2 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-4 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute left-0 top-10 z-50 w-80 rounded-lg border bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <span className="text-sm font-semibold">Notifications</span>
            <button
              onClick={markAllRead}
              disabled={unread === 0}
              className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
            >
              Mark all as read
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && (
              <div className="p-6 text-center text-sm text-muted-foreground">
                You're all caught up.
              </div>
            )}
            {items.map((i) => (
              <button
                key={i.id}
                onClick={() => {
                  markRead(i.id);
                  setOpen(false);
                  navigate(i.href);
                }}
                className="flex w-full items-start gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-accent"
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    i.read ? "bg-transparent" : "bg-blue-600"
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm", !i.read && "font-semibold")}>
                    {i.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{i.body}</span>
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground">{i.time}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Variant B: "Inbox" sidebar item with count pill + full inbox page
// =============================================================================

function InboxNavItem() {
  const unread = useUnread();
  return (
    <NavLink
      to="/prototype/notifications"
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )
      }
    >
      <Inbox className="size-4" />
      Inbox
      {unread > 0 && (
        <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
          {unread}
        </span>
      )}
    </NavLink>
  );
}

/** The full inbox page, rendered by routes/prototype.notifications.tsx */
export function InboxPage() {
  const { items, variant } = useProtoState();
  const unread = useUnread();
  const [tab, setTab] = useState<"all" | "unread">("all");
  const navigate = useNavigate();
  const shown = tab === "all" ? items : items.filter((i) => !i.read);
  const groups = ["Today", "Yesterday", "Earlier"] as const;

  return (
    <div className="mx-auto max-w-3xl p-8">
      {variant !== "B" && (
        <div className="mb-4 rounded-md border border-dashed p-2 text-xs text-muted-foreground">
          Prototype: this page belongs to variant B. Switch to B to see its sidebar entry.
        </div>
      )}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inbox</h1>
          <p className="text-sm text-muted-foreground">{unread} unread</p>
        </div>
        <button
          onClick={markAllRead}
          disabled={unread === 0}
          className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent disabled:opacity-40"
        >
          <CheckCheck className="size-4" />
          Mark all as read
        </button>
      </div>

      <div className="mb-4 inline-flex rounded-lg bg-muted p-1 text-sm">
        {(["all", "unread"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-md px-3 py-1 font-medium capitalize",
              tab === t ? "bg-background shadow-sm" : "text-muted-foreground"
            )}
          >
            {t}
            {t === "unread" && ` (${unread})`}
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          {tab === "unread" ? "No unread notifications." : "Nothing here yet."}
        </div>
      )}

      {groups.map((g) => {
        const rows = shown.filter((i) => i.group === g);
        if (rows.length === 0) return null;
        return (
          <section key={g} className="mb-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {g}
            </h2>
            <ul className="divide-y rounded-lg border">
              {rows.map((i) => (
                <li key={i.id} className="flex items-start gap-3 p-4">
                  <span className="mt-0.5 rounded-full bg-muted p-2">{TYPE_ICON[i.type]}</span>
                  <button
                    onClick={() => {
                      markRead(i.id);
                      navigate(i.href);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className={cn("block text-sm", !i.read ? "font-semibold" : "font-medium")}>
                      {i.title}
                    </span>
                    <span className="block text-sm text-muted-foreground">{i.body}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{i.time}</span>
                  </button>
                  <button
                    onClick={() => markRead(i.id, !i.read)}
                    className="shrink-0 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  >
                    {i.read ? "Mark unread" : "Mark read"}
                  </button>
                  {!i.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-blue-600" />}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// =============================================================================
// Variant C: right-hand drawer, dot badge, opening = "seen"
// =============================================================================

function DrawerTrigger({ onOpen }: { onOpen: () => void }) {
  const unread = useUnread();
  return (
    <button
      onClick={onOpen}
      className="relative flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    >
      <span className="relative">
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 size-2 rounded-full bg-red-600 ring-2 ring-sidebar" />
        )}
      </span>
      Activity
      {unread > 0 && <span className="ml-auto text-xs text-red-600">New</span>}
    </button>
  );
}

function Drawer({ onClose }: { onClose: () => void }) {
  const { items, highlighted } = useProtoState();
  const navigate = useNavigate();
  const groups = ["Today", "Yesterday", "Earlier"] as const;

  return (
    <aside className="absolute inset-y-0 right-0 z-40 flex w-96 flex-col border-l bg-background shadow-2xl">
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <span className="font-semibold">Activity</span>
        <button onClick={onClose} className="rounded-md p-1 hover:bg-accent" title="Close">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {items.length === 0 && (
          <div className="p-8 text-center text-sm text-muted-foreground">Nothing yet.</div>
        )}
        {groups.map((g) => {
          const rows = items.filter((i) => i.group === g);
          if (rows.length === 0) return null;
          return (
            <section key={g} className="mb-4">
              <h2 className="mb-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {g}
              </h2>
              <div className="space-y-1.5">
                {rows.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => {
                      onClose();
                      navigate(i.href);
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:bg-accent",
                      highlighted.includes(i.id) ? "bg-blue-50 dark:bg-blue-950/40" : "bg-muted/40"
                    )}
                  >
                    {TYPE_ICON[i.type]}
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{i.title}</span>
                      <span className="block text-xs text-muted-foreground">{i.body}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{i.time}</span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <p className="border-t px-4 py-2 text-xs text-muted-foreground">
        Opening this panel marks everything as seen; new items stay highlighted until you close it.
      </p>
    </aside>
  );
}

// =============================================================================
// Wiring: slots for the real layout + the floating switcher
// =============================================================================

export function usePrototypeNotifications(
  currentUser: { role: string } | null,
  isTeamAdmin: boolean
) {
  const { variant } = useProtoState();
  const [params] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (currentUser) ensureSeed(currentUser.role, isTeamAdmin);

  // Sync ?variant= into the store (the store survives client-side navigation,
  // which drops the query param).
  const urlVariant = params.get("variant");
  useEffect(() => {
    if (urlVariant && (VARIANTS as string[]).includes(urlVariant)) {
      setVariant(urlVariant as Variant);
    }
  }, [urlVariant]);

  useEffect(() => {
    if (variant !== "C") setDrawerOpen(false);
  }, [variant]);

  if (!currentUser) return { headerAddon: null, navAddon: null, overlay: null };

  function openDrawer() {
    openDrawerSeen();
    setDrawerOpen(true);
  }
  function closeDrawer() {
    closeDrawerSeen();
    setDrawerOpen(false);
  }

  return {
    headerAddon: variant === "A" ? <BellDropdown /> : null,
    navAddon:
      variant === "B" ? (
        <InboxNavItem />
      ) : variant === "C" ? (
        <DrawerTrigger onOpen={openDrawer} />
      ) : null,
    overlay: variant === "C" && drawerOpen ? <Drawer onClose={closeDrawer} /> : null,
  };
}

export function PrototypeSwitcher() {
  const { variant } = useProtoState();
  const [params, setParams] = useSearchParams();

  function go(v: Variant) {
    setVariant(v);
    const next = new URLSearchParams(params);
    next.set("variant", v);
    setParams(next, { replace: true });
  }
  function cycle(dir: 1 | -1) {
    const i = VARIANTS.indexOf(variant);
    go(VARIANTS[(i + dir + VARIANTS.length) % VARIANTS.length]);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowLeft") cycle(-1);
      if (e.key === "ArrowRight") cycle(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (import.meta.env.PROD) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-zinc-900 px-3 py-1.5 text-sm text-white shadow-xl ring-1 ring-white/20">
      <button onClick={() => cycle(-1)} className="rounded-full px-2 hover:bg-white/20">
        ←
      </button>
      <span className="min-w-44 text-center font-medium">
        {variant} ({VARIANT_NAMES[variant]})
      </span>
      <button onClick={() => cycle(1)} className="rounded-full px-2 hover:bg-white/20">
        →
      </button>
      <span className="mx-1 h-4 w-px bg-white/30" />
      <button onClick={resetFake} className="rounded-full px-2 text-xs hover:bg-white/20">
        Reset data
      </button>
    </div>
  );
}
