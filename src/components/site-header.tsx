import Link from "next/link";
import { getCachedSession } from "@/lib/auth";

export async function SiteHeader() {
  const session = await getCachedSession().catch(() => null);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent text-sm font-bold text-white">
            TA
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight">
              THA Venues
            </span>
            <span className="block text-xs text-muted">
              Community &amp; sporting facility booking
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-[var(--radius-sm)] px-3 py-2 text-ink-soft transition-colors hover:bg-accent-soft hover:text-accent-deep"
          >
            Facilities
          </Link>
          {session && (
            <Link
              href="/bookings"
              className="rounded-[var(--radius-sm)] px-3 py-2 text-ink-soft transition-colors hover:bg-accent-soft hover:text-accent-deep"
            >
              My bookings
            </Link>
          )}
          {session && (session.role === "admin" || session.role === "staff") && (
            <Link
              href="/admin"
              className="rounded-[var(--radius-sm)] px-3 py-2 text-ink-soft transition-colors hover:bg-accent-soft hover:text-accent-deep"
            >
              Admin
            </Link>
          )}
          {session ? (
            <div className="ml-2 flex items-center gap-2">
              <span className="hidden text-xs text-muted sm:block">
                {session.name}
              </span>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="rounded-[var(--radius-sm)] border border-line px-3 py-2 text-xs font-medium text-ink-soft transition-colors hover:border-accent hover:text-accent-deep"
                >
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-2 rounded-[var(--radius-sm)] bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-deep"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
