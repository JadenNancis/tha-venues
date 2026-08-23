import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookingSlots, bookings, facilities, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { BOOKING_STATUSES } from "@/lib/bookings";
import { cn, STATUS_LABELS, STATUS_TONE } from "@/lib/ui";
import { AdminSearch } from "@/components/admin-search";
import { AdminQueue } from "@/components/admin-queue";
import { CountUp } from "@/components/motion-primitives";
import { PageTransition } from "@/components/page-transition";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  let session: { role: "admin" | "staff" };
  try {
    const s = await requireRole("admin", "staff");
    session = { role: s.role as "admin" | "staff" };
  } catch {
    redirect("/login");
  }

  const status = query.status;
  const q = query.q?.trim().toLowerCase();

  const rows = await db
    .select({
      booking: bookings,
      facility: facilities,
      user: users,
    })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(status ? eq(bookings.status, status as never) : sql`1=1`)
    .orderBy(desc(bookings.createdAt))
    .limit(500);

  const filtered = q
    ? rows.filter(
        (r) =>
          r.booking.reference.toLowerCase().includes(q) ||
          r.booking.eventTitle.toLowerCase().includes(q) ||
          r.user.name.toLowerCase().includes(q) ||
          r.facility.name.toLowerCase().includes(q)
      )
    : rows;

  const bookingIds = filtered.map((r) => r.booking.id);
  const slotRows =
    bookingIds.length > 0
      ? await db
          .select()
          .from(bookingSlots)
          .where(inArray(bookingSlots.bookingId, bookingIds))
          .orderBy(asc(bookingSlots.startAt))
      : [];
  const slotsByBooking = new Map<string, typeof slotRows>();
  for (const s of slotRows) {
    const list = slotsByBooking.get(s.bookingId) ?? [];
    list.push(s);
    slotsByBooking.set(s.bookingId, list);
  }

  const queueRows = filtered.map(({ booking, facility, user }) => ({
    booking,
    facility,
    user,
    slots: slotsByBooking.get(booking.id) ?? [],
  }));

  const counts = await db
    .select({ status: bookings.status, count: sql<number>`count(*)` })
    .from(bookings)
    .groupBy(bookings.status);

  const countByStatus = Object.fromEntries(
    counts.map((c) => [c.status, Number(c.count)])
  );
  const total = counts.reduce((s, c) => s + Number(c.count), 0);
  const awaiting =
    (countByStatus.submitted ?? 0) + (countByStatus.under_review ?? 0);

  return (
    <PageTransition>
      <div className="relative">
        <section className="relative overflow-hidden border-b border-line">
          <div aria-hidden="true" className="aurora opacity-60" />
          <div className="relative mx-auto max-w-6xl px-6 pb-10 pt-12">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="eyebrow flex items-center gap-2">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  THA staff
                </p>
                <h1 className="display-xl mt-3 text-4xl sm:text-5xl">
                  Booking queue
                </h1>
                <p className="mt-3 text-sm text-ink-soft">
                  {awaiting > 0 ? (
                    <>
                      <span className="tnum font-bold text-warn">{awaiting}</span>{" "}
                      {awaiting === 1 ? "request needs" : "requests need"} your
                      attention.
                    </>
                  ) : (
                    "Nothing waiting — the queue is clear."
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/admin/availability"
                  transitionTypes={["nav-forward"]}
                  className="btn btn-secondary"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="4" width="15" height="13.5" rx="2" />
                    <path
                      d="M2.5 8h15M6.5 2.5V5M13.5 2.5V5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Venue availability
                </Link>
                <AdminSearch />
              </div>
            </div>

            {/* Totals across the whole queue, not just the active filter. */}
            <dl className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="All requests" value={total} tone="bg-accent" />
              <StatCard
                label="Awaiting review"
                value={awaiting}
                tone={STATUS_TONE.submitted.dot}
              />
              <StatCard
                label="Approved"
                value={countByStatus.approved ?? 0}
                tone={STATUS_TONE.approved.dot}
              />
              <StatCard
                label="Completed"
                value={countByStatus.completed ?? 0}
                tone={STATUS_TONE.completed.dot}
              />
            </dl>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="-mx-1 flex flex-wrap gap-2 px-1">
            <Link
              href="/admin"
              className={cn("pill shrink-0", !status && "pill-active")}
            >
              All
              <span className="tnum text-[11px] opacity-70">{total}</span>
            </Link>
            {BOOKING_STATUSES.map((s) => (
              <Link
                key={s}
                href={`/admin?status=${s}`}
                className={cn("pill shrink-0", status === s && "pill-active")}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    status === s ? "bg-white/80" : STATUS_TONE[s].dot
                  )}
                />
                {STATUS_LABELS[s]}
                <span className="tnum text-[11px] opacity-70">
                  {countByStatus[s] ?? 0}
                </span>
              </Link>
            ))}
          </div>

          {q && (
            <p className="mt-5 text-sm text-muted">
              <span className="tnum font-semibold text-ink-soft">
                {filtered.length}
              </span>{" "}
              {filtered.length === 1 ? "result" : "results"} for “{q}” ·{" "}
              <Link
                href={status ? `/admin?status=${status}` : "/admin"}
                className="font-medium text-accent-deep hover:underline"
              >
                clear search
              </Link>
            </p>
          )}

          <AdminQueue rows={queueRows} role={session.role} />
        </div>
      </div>
    </PageTransition>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="card reveal p-4">
      <dt className="flex items-center gap-2">
        <span className={cn("h-1.5 w-1.5 rounded-full", tone)} />
        <span className="section-label">{label}</span>
      </dt>
      <dd className="font-display mt-1.5 text-3xl font-semibold tracking-tight">
        <CountUp value={value} />
      </dd>
    </div>
  );
}
