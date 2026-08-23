import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookingSlots, bookings, facilities } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import {
  StatusBadge,
  STATUS_LABELS,
  STATUS_TONE,
  EVENT_TYPE_LABELS,
  cn,
  formatMoney,
} from "@/lib/ui";
import type { BookingStatus } from "@/lib/bookings";
import { CancelBookingButton } from "@/components/cancel-booking-button";
import { FacilityArt } from "@/components/facility-art";
import { PageTransition } from "@/components/page-transition";

export const dynamic = "force-dynamic";

const CANCELLABLE = ["submitted", "under_review", "approved"] as const;

function formatDate(d: Date): string {
  return new Date(d).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRange(start: Date, end: Date, slotCount: number): string {
  const startStr = formatDate(start);
  if (slotCount > 1) {
    return `${startStr} · ${slotCount} days`;
  }
  const endTime = new Date(end).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${startStr} – ${endTime}`;
}

export default async function BookingsPage() {
  const session = await requireUser().catch(() => null);
  if (!session) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <div className="card card-lg dot-grid p-10">
          <p className="font-display text-xl font-semibold">
            Sign in to see your bookings
          </p>
          <p className="mt-2 text-sm text-muted">
            Your requests, their status and every update all live here.
          </p>
          <Link
            href="/login?next=/bookings"
            transitionTypes={["nav-forward"]}
            className="btn btn-primary mt-6"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const rows = await db
    .select({
      booking: bookings,
      facility: facilities,
      slotCount: sql<number>`(
        SELECT count(*) FROM ${bookingSlots} WHERE ${bookingSlots.bookingId} = ${bookings.id}
      )`,
    })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .where(eq(bookings.userId, session.userId))
    .orderBy(desc(bookings.createdAt))
    .limit(200);

  const countByStatus = new Map<BookingStatus, number>();
  for (const { booking } of rows) {
    countByStatus.set(
      booking.status,
      (countByStatus.get(booking.status) ?? 0) + 1
    );
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="reveal">
          <p className="eyebrow">Your account</p>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight">
            My bookings
          </h1>
          <p className="mt-2 text-sm text-muted">
            Requests you&apos;ve submitted for THA-managed facilities.
          </p>
        </header>

        {/* Status summary: shows at a glance what's waiting and what's settled. */}
        {rows.length > 0 && (
          <div className="reveal mt-7 flex flex-wrap gap-2">
            {(Object.keys(STATUS_LABELS) as BookingStatus[])
              .filter((s) => countByStatus.has(s))
              .map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-[var(--shadow-xs)]"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      STATUS_TONE[s].dot
                    )}
                  />
                  {STATUS_LABELS[s]}
                  <span className="tnum text-muted">
                    {countByStatus.get(s)}
                  </span>
                </span>
              ))}
          </div>
        )}

        <div className="mt-8 space-y-4">
          {rows.length === 0 && (
            <div className="dot-grid rounded-[var(--radius-lg)] border border-dashed border-line p-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-[var(--shadow-sm)]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="16" rx="2.5" />
                  <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
                </svg>
              </div>
              <p className="font-display mt-5 text-lg font-semibold">
                No bookings yet
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                Find a hall, ground or court near you and submit your first
                request — it takes about a minute.
              </p>
              <Link
                href="/"
                transitionTypes={["nav-forward"]}
                className="btn btn-primary mt-6"
              >
                Browse facilities
              </Link>
            </div>
          )}

          {rows.map(({ booking, facility, slotCount }) => {
            const cancellable = (CANCELLABLE as readonly string[]).includes(
              booking.status
            );
            return (
              <article
                key={booking.id}
                className="card card-lg card-lift reveal-scroll group grid gap-4 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5"
              >
                {/* Venue artwork doubles as a visual index — you recognise the
                    place before you read its name. */}
                <Link
                  href={`/facilities/${facility.slug}`}
                  transitionTypes={["nav-forward"]}
                  aria-label={facility.name}
                  className="relative hidden h-[86px] w-[130px] shrink-0 overflow-hidden rounded-[var(--radius-sm)] sm:block"
                >
                  <div className="absolute inset-0 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-110">
                    <FacilityArt slug={facility.slug} type={facility.type} />
                  </div>
                </Link>

                <Link
                  href={`/bookings/${booking.id}`}
                  transitionTypes={["nav-forward"]}
                  className="min-w-0"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="tnum text-[11px] font-bold tracking-wide text-muted">
                      {booking.reference}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>
                  <h2 className="font-display mt-1.5 truncate text-lg font-semibold tracking-tight transition-colors group-hover:text-accent-deep">
                    {booking.eventTitle}
                  </h2>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {facility.name}
                  </p>
                  <p className="tnum mt-2 text-sm text-ink-soft">
                    {formatRange(booking.startAt, booking.endAt, slotCount)}
                  </p>
                </Link>

                <div className="flex items-end justify-between gap-3 border-t border-line-soft pt-3 sm:flex-col sm:items-end sm:border-none sm:pt-0 sm:text-right">
                  <div>
                    <p className="section-label">Fee</p>
                    <p className="tnum font-display mt-0.5 text-xl font-semibold text-accent-deep">
                      {formatMoney(booking.feeAmount)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {EVENT_TYPE_LABELS[booking.eventType] ?? booking.eventType}
                    </p>
                  </div>
                  {cancellable && <CancelBookingButton bookingId={booking.id} />}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
