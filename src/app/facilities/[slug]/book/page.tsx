import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { getCachedSession } from "@/lib/auth";
import { BOOKABLE_FACILITY_STATUSES } from "@/lib/bookings";
import { BookingForm } from "@/components/booking-form";
import { FACILITY_TYPE_LABELS } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string; start?: string; end?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const session = await getCachedSession().catch(() => null);
  if (!session) notFound();

  const facility = await db
    .select()
    .from(facilities)
    .where(eq(facilities.slug, slug))
    .limit(1)
    .then((r) => r[0]);
  if (!facility || !facility.active) notFound();

  const bookable =
    facility.bookingStatus != null &&
    BOOKABLE_FACILITY_STATUSES.has(facility.bookingStatus);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-accent-deep">
          Facilities
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/facilities/${facility.slug}`} className="hover:text-accent-deep">
          {facility.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink-soft">Book</span>
      </nav>

      <h1 className="reveal mt-6 text-3xl font-semibold tracking-tight">
        Book {facility.name}
      </h1>
      <p className="reveal mt-2 text-sm text-muted">
        {FACILITY_TYPE_LABELS[facility.type]} · {facility.community}
      </p>

      {!bookable ? (
        <div className="reveal mt-8 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
          <p className="text-sm text-ink-soft">
            This facility is not yet bookable online. Contact{" "}
            <span className="font-medium text-ink">{facility.bookingAuthority ?? "the THA"}</span>
            {facility.bookingPhone && (
              <>
                {" "}on <span className="tnum font-medium text-ink">{facility.bookingPhone}</span>
              </>
            )}
            {" "}to enquire about availability and booking.
          </p>
          <Link
            href={`/facilities/${facility.slug}`}
            className="mt-5 inline-block rounded-[var(--radius-sm)] border border-line px-4 py-2.5 text-sm font-medium text-ink-soft transition-colors hover:border-accent hover:text-accent-deep"
          >
            Back to facility
          </Link>
        </div>
      ) : (
        <div className="reveal mt-8 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8" style={{ animationDelay: "80ms" }}>
          <BookingForm
            facility={facility}
            defaultDate={query.date}
            defaultStart={query.start}
            defaultEnd={query.end}
          />
        </div>
      )}

      <p className="mt-6 text-xs text-muted">
        Booking reference and status will be emailed to you at{" "}
        <span className="font-medium text-ink-soft">{session.email}</span>.
        Submissions are reviewed by THA staff before approval.
      </p>
    </div>
  );
}
