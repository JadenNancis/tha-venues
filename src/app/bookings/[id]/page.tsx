import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getBookingWithDetails } from "@/lib/bookings";
import { requireUser } from "@/lib/auth";
import { StatusBadge, EVENT_TYPE_LABELS, formatMoney } from "@/lib/ui";
import { BookingActions } from "@/components/booking-actions";
import { BookingProgress } from "@/components/booking-progress";
import { SuccessBurst } from "@/components/motion-primitives";
import { PageTransition } from "@/components/page-transition";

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
  searchParams: Promise<{ created?: string; from?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const session = await requireUser().catch(() => null);
  if (!session) redirect("/login");

  const detail = await getBookingWithDetails(id);
  if (!detail) notFound();

  const { booking, facility, slots, events } = detail;
  if (session.role === "user" && booking.userId !== session.userId) notFound();

  const fromAdmin = query.from === "admin";
  const isStaff = session.role === "admin" || session.role === "staff";
  const cancellable = ["submitted", "under_review", "approved"].includes(
    booking.status
  );

  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl px-6 py-10">
        <nav className="flex items-center gap-2 text-sm text-muted">
          <Link
            href={fromAdmin ? "/admin" : "/bookings"}
            transitionTypes={["nav-back"]}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-accent-deep"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                d="M13 8H4m0 0 3.4-3.4M4 8l3.4 3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {fromAdmin ? "Booking queue" : "My bookings"}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="tnum text-ink-soft">{booking.reference}</span>
        </nav>

        {query.created && (
          <div className="relative mt-6">
            {/* Confetti fires once, from the centre of the banner. */}
            <SuccessBurst />
            <div className="banner banner-success reveal relative flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  aria-hidden="true"
                >
                  <path
                    d="m3.5 8.5 3 3 6-7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                <strong className="font-semibold">Booking submitted.</strong>{" "}
                Reference{" "}
                <span className="tnum font-semibold">{booking.reference}</span>. A
                THA staff member will review it shortly — we&apos;ll email and
                notify you the moment the status changes.
              </span>
            </div>
          </div>
        )}

        <header className="mt-7 flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                {booking.eventTitle}
              </h1>
              <StatusBadge status={booking.status} />
            </div>
            <p className="mt-2 text-sm text-muted">
              <span className="tnum font-medium text-ink-soft">
                {booking.reference}
              </span>{" "}
              ·{" "}
              <Link
                href={`/facilities/${facility.slug}`}
                transitionTypes={["nav-forward"]}
                className="transition-colors hover:text-accent-deep"
              >
                {facility.name}
              </Link>
            </p>
          </div>

          <div className="card shrink-0 px-5 py-3 text-right">
            <p className="section-label">Fee</p>
            <p className="tnum font-display mt-0.5 text-2xl font-semibold text-accent-deep">
              {formatMoney(booking.feeAmount)}
            </p>
          </div>
        </header>

        <section className="card card-lg reveal mt-8 px-6 py-7">
          <BookingProgress status={booking.status} />
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="card card-lg reveal-scroll p-6">
            <h2 className="section-label">Details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {slots.map((slot, i) => (
                <div key={slot.id} className="flex justify-between gap-4">
                  <dt className="text-muted">
                    {slots.length > 1 ? `Day ${i + 1}` : "When"}
                  </dt>
                  <dd className="tnum text-right font-medium">
                    {formatDate(slot.startAt)} –{" "}
                    {new Date(slot.endAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Event type</dt>
                <dd className="font-medium">
                  {EVENT_TYPE_LABELS[booking.eventType] ?? booking.eventType}
                </dd>
              </div>
              {booking.expectedAttendees != null && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Expected attendees</dt>
                  <dd className="tnum font-medium">
                    {booking.expectedAttendees}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-line pt-3">
                <dt className="text-muted">Deposit</dt>
                <dd className="tnum font-semibold">
                  {formatMoney(booking.depositPaid)} paid
                </dd>
              </div>
            </dl>

            {booking.adminNotes && (
              <p className="mt-4 rounded-[var(--radius-sm)] bg-surface-sunk p-3 text-xs leading-relaxed text-ink-soft">
                <span className="font-semibold">Staff note:</span>{" "}
                {booking.adminNotes}
              </p>
            )}
            {booking.cancellationReason && (
              <p className="mt-3 rounded-[var(--radius-sm)] bg-red-bg p-3 text-xs leading-relaxed text-danger">
                <span className="font-semibold">Cancellation reason:</span>{" "}
                {booking.cancellationReason}
              </p>
            )}
          </section>

          <section className="card card-lg reveal-scroll p-6">
            <h2 className="section-label">Timeline</h2>
            <ol className="mt-4 space-y-4">
              {[...events].reverse().map((ev, i) => (
                <li key={ev.id} className="relative pl-7">
                  {/* Rail connecting the events, stopping at the last dot. */}
                  {i < events.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[5px] top-4 h-full w-px bg-line"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={cnDot(i)}
                    style={{
                      animation: `pop-in 380ms var(--ease-spring) ${i * 70}ms both`,
                    }}
                  />
                  <p className="text-sm font-semibold capitalize text-ink">
                    {ev.toStatus.replace("_", " ")}
                    {ev.fromStatus && (
                      <span className="font-normal text-muted">
                        {" "}
                        from {ev.fromStatus.replace("_", " ")}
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
          </section>
        </div>

        <BookingActions
          bookingId={booking.id}
          status={booking.status}
          role={session.role}
          canCancel={cancellable && (session.role === "user" || fromAdmin)}
          canReview={isStaff && fromAdmin}
        />
      </div>
    </PageTransition>
  );
}

/** Newest event gets the solid accent dot; older ones fade back. */
function cnDot(index: number): string {
  return index === 0
    ? "absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-accent/15"
    : "absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-line";
}
