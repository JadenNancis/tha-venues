"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Notification } from "@/db/schema";
import { cn } from "@/lib/ui";

function timeAgo(iso: Date): string {
  const then = new Date(iso).getTime();
  const mins = Math.max(1, Math.round((Date.now() - then) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function NotificationsList({
  items,
  isStaff,
}: {
  items: Notification[];
  isStaff: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [read, setRead] = useState<Set<string>>(
    () => new Set(items.filter((n) => n.readAt).map((n) => n.id))
  );
  const [busy, setBusy] = useState(false);

  const unreadCount = items.length - read.size;

  async function markOne(id: string) {
    if (read.has(id)) return;
    // Optimistic flip; refresh on failure via reload is acceptable.
    setRead((prev) => new Set(prev).add(id));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id] }),
      });
    } catch {
      // Best-effort; the row stays unread server-side and will re-sync on load.
    }
  }

  async function markAll() {
    if (unreadCount === 0) return;
    setBusy(true);
    setRead(new Set(items.map((n) => n.id)));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } catch {
      // Best-effort.
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="dot-grid mt-8 rounded-[var(--radius-lg)] border border-dashed border-line p-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-[var(--shadow-sm)]">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path
              d="M12 3a6.5 6.5 0 0 0-6.5 6.5c0 4.2-1.4 5.7-2.1 6.4a.9.9 0 0 0 .7 1.6h15.8a.9.9 0 0 0 .7-1.6c-.7-.7-2.1-2.2-2.1-6.4A6.5 6.5 0 0 0 12 3Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M9.8 19.5a2.3 2.3 0 0 0 4.4 0" strokeLinecap="round" />
          </svg>
        </div>
        <p className="font-display mt-5 text-lg font-semibold">All quiet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          You&apos;ll be notified here when your bookings are reviewed, approved
          or cancelled.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          {unreadCount > 0 ? (
            <>
              <span className="tnum font-bold text-accent-deep">
                {unreadCount}
              </span>{" "}
              unread
            </>
          ) : (
            "You’re all caught up"
          )}
        </p>
        <button
          type="button"
          disabled={unreadCount === 0 || busy}
          onClick={() => void markAll()}
          className="btn btn-secondary btn-sm"
        >
          {busy ? "Marking…" : "Mark all as read"}
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {items.map((n, i) => {
          const isUnread = !read.has(n.id);
          const href = n.bookingId
            ? `/bookings/${n.bookingId}${isStaff ? "?from=admin" : ""}`
            : undefined;
          return (
            <motion.li
              key={n.id}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.34,
                delay: Math.min(i, 8) * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <a
                href={href ?? "#"}
                onClick={(e) => {
                  if (!href) {
                    e.preventDefault();
                    return;
                  }
                  e.preventDefault();
                  void markOne(n.id);
                  router.push(href);
                }}
                className={cn(
                  "flex items-start gap-3 rounded-[var(--radius)] border bg-surface px-4 py-3.5 transition-all duration-200",
                  href && "hover:-translate-y-px hover:shadow-[var(--shadow-sm)]",
                  isUnread
                    ? "border-accent/25 bg-accent-soft/40"
                    : "border-line",
                  href && "hover:border-accent/45"
                )}
              >
                <span
                  className={cn(
                    "relative mt-1.5 h-2 w-2 shrink-0 rounded-full",
                    isUnread ? "live-dot bg-accent text-accent" : "bg-line"
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(
                        "text-sm font-bold",
                        isUnread ? "text-ink" : "text-ink-soft"
                      )}
                    >
                      {n.title}
                    </span>
                    <span className="tnum shrink-0 text-xs text-muted">
                      {timeAgo(n.createdAt)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-sm leading-relaxed",
                      isUnread ? "text-ink-soft" : "text-muted"
                    )}
                  >
                    {n.body}
                  </span>
                </span>
                {href && (
                  <svg
                    viewBox="0 0 16 16"
                    className="mt-1 h-3.5 w-3.5 shrink-0 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      d="m6 4 4 4-4 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </a>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
