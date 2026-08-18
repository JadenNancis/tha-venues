import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { getBookingWithDetails } from "@/lib/bookings";
import { requireUser } from "@/lib/auth";
import { StatusBadge, EVENT_TYPE_LABELS, formatMoney } from "@/lib/ui";
import { BookingActions } from "@/components/booking-actions";

export const dynamic = "force-dynamic";

function formatDate(d: Date): string {
  return new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const session = await requireUser().catch(() => null);
  if (!session) redirect("/login");

  const detail = await getBookingWithDetails(id);
  if (!detail) notFound();

  const { booking, facility, user, events } = detail;
  if (session.role === "user" && booking.userId !== session.userId) notFound();

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <nav className="text-sm text-muted">
        <Link href="/bookings" className="hover:text-accent-deep">
          My bookings
        </Link>
        <span className="mx-2">/</span>
        <span className="tnum text-ink-soft">{booking.reference}</span>
      </nav>

      {query.created && (
        <p className="mt-6 rounded-[var(--radius)] border border-success/30 bg-green-bg px-4 py-3 text-sm text-success">
          Booking submitted — reference{" "}
          <span className="tnum font-semibold">{booking.reference}</span>. A THA
          staff member will review it shortly.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">
              {booking.eventTitle}
            </h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="mt-2 text-sm text-muted">
            <span className="tnum">{booking.reference}</span> · {facility.name}
          </p>
        </div>
        <p className="tnum rounded-[var(--radius-sm)] border border-line bg-surface px-4 py-2 text-right text-sm">
          <span className="block text-xs text-muted">Fee</span>
          <span className="font-semibold text-accent-deep">
            {formatMoney(booking.feeAmount)}
          </span>
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-[var(--radius)] border border-line bg-surface p-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
            Details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Start</dt>
              <dd className="tnum text-right">{formatDate(booking.startAt)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">End</dt>
              <dd className="tnum text-right">{formatDate(booking.endAt)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Event type</dt>
              <dd>{EVENT_TYPE_LABELS[booking.eventType] ?? booking.eventType}</dd>
            </div>
            {booking.expectedAttendees != null && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Expected attendees</dt>
                <dd className="tnum">{booking.expectedAttendees}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <dt className="text-muted">Deposit</dt>
              <dd className="tnum font-medium">
                {formatMoney(booking.depositPaid)} paid
              </dd>
            </div>
            {booking.adminNotes && (
              <div className="rounded-[var(--radius-sm)] bg-background p-3 text-xs text-ink-soft">
                Staff note: {booking.adminNotes}
              </div>
            )}
            {booking.cancellationReason && (
              <div className="rounded-[var(--radius-sm)] bg-red-bg p-3 text-xs text-danger">
                Cancellation reason: {booking.cancellationReason}
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-[var(--radius)] border border-line bg-surface p-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
            Timeline
          </h2>
          <ol className="mt-4 space-y-4">
            {[...events].reverse().map((ev) => (
              <li key={ev.id} className="relative pl-6">
                <span className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                <p className="text-sm">
                  <span className="font-medium capitalize">{ev.toStatus}</span>
                  {ev.fromStatus && (
                    <span className="text-muted">
                      {" "}
                      (from {ev.fromStatus})
                    </span>
                  )}
                </p>
                <p className="tnum mt-0.5 text-xs text-muted">
                  {formatDate(ev.createdAt)}
                  {ev.note ? ` — ${ev.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <BookingActions
        bookingId={booking.id}
        status={booking.status}
        role={session.role}
        canCancel={
          session.role === "user"
            ? ["submitted", "under_review", "approved"].includes(booking.status)
            : ["submitted", "under_review", "approved"].includes(booking.status)
        }
        canReview={session.role === "admin" || session.role === "staff"}
      />
    </div>
  );
}
