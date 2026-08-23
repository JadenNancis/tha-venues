import Link from "next/link";
import { and, eq, isNull } from "drizzle-orm";
import { getCachedSession } from "@/lib/auth";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { NotificationBell } from "@/components/notification-bell";
import { HeaderNav, type NavItem } from "@/components/header-nav";

export async function SiteHeader() {
  const session = await getCachedSession().catch(() => null);
  const unread = session
    ? await db
        .select({ count: notifications.id })
        .from(notifications)
        .where(
          and(eq(notifications.userId, session.userId), isNull(notifications.readAt))
        )
        .then((r) => r.length)
    : 0;

  const isStaff = session?.role === "admin" || session?.role === "staff";
  const navItems: NavItem[] = [
    { href: "/", label: "Facilities" },
    ...(session ? [{ href: "/bookings", label: "My bookings" }] : []),
    ...(isStaff ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    // `viewTransitionName` anchors the header so page content slides beneath
    // it during navigation instead of the whole viewport moving.
    <header
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-40 border-b border-line/70 bg-background/72 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 sm:gap-3"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-accent-bright via-accent to-accent-deep text-[13px] font-bold text-white shadow-[var(--shadow-sm)] transition-shadow duration-300 group-hover:shadow-[var(--shadow-glow)]">
            TA
            {/* Inner highlight gives the mark a tactile, embossed edge. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25"
            />
          </span>
          <span className="leading-tight">
            <span className="font-display block text-[16px] font-semibold tracking-tight">
              THA Venues
            </span>
            <span className="hidden text-[11px] text-muted sm:block">
              Community &amp; sporting facility booking
            </span>
          </span>
        </Link>

        <nav className="no-scrollbar -mx-1 flex min-w-0 items-center gap-1 overflow-x-auto px-1 py-1">
          <HeaderNav items={navItems} />

          {session ? (
            <div className="ml-1 flex shrink-0 items-center gap-2">
              <NotificationBell initialCount={unread} />
              <span className="hidden text-xs text-muted sm:block">
                {session.name}
              </span>
              <form action="/api/auth/logout" method="post">
                <button type="submit" className="btn btn-secondary btn-sm">
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="btn btn-primary btn-sm ml-1.5 shrink-0 sm:ml-2.5"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
