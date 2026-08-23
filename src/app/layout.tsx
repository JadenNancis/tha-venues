import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Display face for headlines. SOFT/WONK give Fraunces its tropical warmth. */
const displaySerif = Fraunces({
  variable: "--font-display-serif",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

export const metadata: Metadata = {
  title: {
    default: "THA Venues — Community & Sporting Facility Booking",
    template: "%s · THA Venues",
  },
  description:
    "Book community and sporting facilities across Tobago — halls, grounds, courts and complexes managed by the Tobago House of Assembly.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${displaySerif.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col">
        {/* Page-wide ambient wash. Sits behind everything and never scrolls,
            so long pages keep a consistent sense of light. */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 opacity-45"
        >
          <div className="aurora" />
        </div>

        <SiteHeader />

        <main className="relative flex-1">{children}</main>

        <SiteFooter />
      </body>
    </html>
  );
}

function SiteFooter() {
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-surface">
      {/* Hairline of brand colour along the top edge. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent-bright via-accent to-accent-deep text-sm font-bold text-white shadow-[var(--shadow-glow)]">
              TA
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              THA Venues
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A Tobago House of Assembly digitisation pilot — bringing every
            community hall, recreation ground and sporting complex on the island
            into one place you can actually book from.
          </p>
        </div>

        <div>
          <h2 className="section-label">Browse</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link
                href="/"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                All facilities
              </Link>
            </li>
            <li>
              <Link
                href="/?type=recreation_ground"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                Recreation grounds
              </Link>
            </li>
            <li>
              <Link
                href="/?type=hall"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                Halls
              </Link>
            </li>
            <li>
              <Link
                href="/?type=hard_court"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                Hard courts
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="section-label">Your account</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link
                href="/bookings"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                My bookings
              </Link>
            </li>
            <li>
              <Link
                href="/notifications"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                Notifications
              </Link>
            </li>
            <li>
              <Link
                href="/register"
                className="text-ink-soft transition-colors hover:text-accent-deep"
              >
                Create an account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>THA Venues — a Tobago House of Assembly digitisation pilot.</p>
          <p className="tnum">Rates in Trinidad &amp; Tobago dollars (TTD)</p>
        </div>
      </div>
    </footer>
  );
}
