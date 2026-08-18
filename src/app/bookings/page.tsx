import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, facilities } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { StatusBadge, EVENT_TYPE_LABELS, formatMoney } from "@/lib/ui";

export const dynamic = "force-dynamic";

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

export default async function BookingsPage() {
  const session = await requireUser().catch(() => null);
  if (!session) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16 text-center">
        <p className="text-muted">
          Sign in to view your bookings.{" "}
          <Link href="/login" className="font-medium text-accent-deep hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  const rows = await db
    .select({ booking: bookings, facility: facilities })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .where(eq(bookings.userId, session.userId))
    .orderBy(desc(bookings.createdAt))
    .limit(200);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="reveal text-3xl font-semibold tracking-tight">My bookings</h1>
      <p className="reveal mt-2 text-sm text-muted">
        Requests you&apos;ve submitted for THA-managed facilities.
      </p>

      <div className="mt-8 space-y-4">
        {rows.length === 0 && (
          <div className="rounded-[var(--radius)] border border-dashed border-line p-12 text-center">
            <p className="text-muted">You haven&apos;t made any bookings yet.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-[var(--radius-sm)] bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-deep"
            >
              Browse facilities
            </Link>
          </div>
        )}

        {rows.map(({ booking, facility }) => (
          <Link
            key={booking.id}
            href={`/bookings/${booking.id}`}
            className="reveal grid gap-4 rounded-[var(--radius)] border border-line bg-surface p-6 transition-colors hover:border-accent/40 sm:grid-cols-[1fr_auto] sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="tnum text-xs font-semibold tracking-wide text-muted">
                  {booking.reference}
                </span>
                <StatusBadge status={booking.status} />
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-tight">
                {booking.eventTitle}
              </h2>
              <p className="mt-1 text-sm text-muted">{facility.name}</p>
              <p className="tnum mt-2 text-sm text-ink-soft">
                {formatDate(booking.startAt)} –{" "}
                {new Date(booking.endAt).toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="eyebrow">Fee</p>
              <p className="tnum mt-1 text-lg font-semibold text-accent-deep">
                {formatMoney(booking.feeAmount)}
              </p>
              <p className="mt-1 text-xs text-muted">
                {EVENT_TYPE_LABELS[booking.eventType] ?? booking.eventType}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
