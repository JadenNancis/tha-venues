import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, facilities, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { BOOKING_STATUSES } from "@/lib/bookings";
import { cn, StatusBadge, EVENT_TYPE_LABELS } from "@/lib/ui";
import { AdminSearch } from "@/components/admin-search";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const query = await searchParams;
  try {
    await requireRole("admin", "staff");
  } catch {
    redirect("/login");
  }

  const status = query.status;
  const q = query.q?.trim().toLowerCase();

  let rows = await db
    .select({ booking: bookings, facility: facilities, user: users })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(status ? eq(bookings.status, status as never) : sql`1=1`)
    .orderBy(desc(bookings.createdAt))
    .limit(500);

  if (q) {
    rows = rows.filter(
      (r) =>
        r.booking.reference.toLowerCase().includes(q) ||
        r.booking.eventTitle.toLowerCase().includes(q) ||
        r.user.name.toLowerCase().includes(q) ||
        r.facility.name.toLowerCase().includes(q)
    );
  }

  const counts = await db
    .select({ status: bookings.status, count: sql<number>`count(*)` })
    .from(bookings)
    .groupBy(bookings.status);

  const countByStatus = Object.fromEntries(counts.map((c) => [c.status, Number(c.count)]));

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">THA staff</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Booking queue
          </h1>
        </div>
        <AdminSearch />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/admin"
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm transition-colors",
            !status
              ? "border-accent bg-accent text-white"
              : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"
          )}
        >
          All ({counts.reduce((s, c) => s + Number(c.count), 0)})
        </Link>
        {BOOKING_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin?status=${s}`}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm capitalize transition-colors",
              status === s
                ? "border-accent bg-accent text-white"
                : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"
            )}
          >
            {s.replace("_", " ")} ({countByStatus[s] ?? 0})
          </Link>
        ))}
      </div>

      <div className="mt-8 overflow-x-auto rounded-[var(--radius)] border border-line bg-surface">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-widest text-muted">
              <th className="px-6 py-3 font-medium">Reference</th>
              <th className="px-6 py-3 font-medium">Event</th>
              <th className="px-6 py-3 font-medium">Applicant</th>
              <th className="px-6 py-3 font-medium">Facility</th>
              <th className="px-6 py-3 font-medium">When</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ booking, facility, user }) => (
              <tr
                key={booking.id}
                className="border-b border-line/60 last:border-0 hover:bg-accent-soft/50"
              >
                <td className="px-6 py-4">
                  <Link
                    href={`/bookings/${booking.id}`}
                    className="tnum font-medium text-accent-deep hover:underline"
                  >
                    {booking.reference}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <p className="font-medium text-ink">{booking.eventTitle}</p>
                  <p className="text-xs text-muted">
                    {EVENT_TYPE_LABELS[booking.eventType] ?? booking.eventType}
                    {booking.expectedAttendees
                      ? ` · ${booking.expectedAttendees} ppl`
                      : ""}
                  </p>
                </td>
                <td className="px-6 py-4 text-ink-soft">{user.name}</td>
                <td className="px-6 py-4 text-ink-soft">{facility.name}</td>
                <td className="tnum px-6 py-4 text-ink-soft">
                  {new Date(booking.startAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                  <span className="block text-xs text-muted">
                    {new Date(booking.startAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    –{" "}
                    {new Date(booking.endAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={booking.status} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted">
                  No bookings match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
