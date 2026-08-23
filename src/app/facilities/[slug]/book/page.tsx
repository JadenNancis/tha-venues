import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { getCachedSession } from "@/lib/auth";
import { BOOKABLE_FACILITY_STATUSES } from "@/lib/bookings";
import { BookingForm } from "@/components/booking-form";
import { FACILITY_TYPE_LABELS } from "@/lib/ui";
import { FacilityArt } from "@/components/facility-art";
import { FacilityGlyph } from "@/components/facility-glyph";
import { PageTransition } from "@/components/page-transition";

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
    <PageTransition>
      <div className="mx-auto max-w-3xl px-6 py-10">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className="transition-colors hover:text-accent-deep"
          >
            Facilities
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/facilities/${facility.slug}`}
            transitionTypes={["nav-back"]}
            className="truncate transition-colors hover:text-accent-deep"
          >
            {facility.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">Book</span>
        </nav>

        {/* Compact venue banner keeps the artwork present while the form
            takes over as the focus. */}
        <div className="reveal relative mt-5 overflow-hidden rounded-[var(--radius-lg)] shadow-[var(--shadow-md)]">
          <div className="relative h-28 sm:h-32">
            <FacilityArt slug={facility.slug} type={facility.type} />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent"
          />
          <div className="absolute inset-y-0 left-0 flex flex-col justify-center px-6">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80">
              <FacilityGlyph
                type={facility.type}
                className="h-3.5 w-3.5"
                strokeWidth={1.8}
              />
              {FACILITY_TYPE_LABELS[facility.type]} · {facility.community}
            </p>
            <h1 className="display-xl mt-1.5 text-2xl text-white sm:text-3xl">
              Book {facility.name}
            </h1>
          </div>
        </div>

        {!bookable ? (
          <div className="card card-lg reveal mt-8 p-6 sm:p-8">
            <p className="text-sm leading-relaxed text-ink-soft">
              This facility is not yet bookable online. Contact{" "}
              <span className="font-semibold text-ink">
                {facility.bookingAuthority ?? "the THA"}
              </span>
              {facility.bookingPhone && (
                <>
                  {" "}
                  on{" "}
                  <span className="tnum font-semibold text-ink">
                    {facility.bookingPhone}
                  </span>
                </>
              )}{" "}
              to enquire about availability and booking.
            </p>
            <Link
              href={`/facilities/${facility.slug}`}
              transitionTypes={["nav-back"]}
              className="btn btn-secondary mt-6"
            >
              Back to facility
            </Link>
          </div>
        ) : (
          <div
            className="card card-lg reveal mt-8 p-6 sm:p-8"
            style={{ animationDelay: "80ms" }}
          >
            <BookingForm
              facility={facility}
              defaultDate={query.date}
              defaultStart={query.start}
              defaultEnd={query.end}
            />
          </div>
        )}

        <p className="mt-6 text-xs leading-relaxed text-muted">
          Booking reference and status will be emailed to you at{" "}
          <span className="font-semibold text-ink-soft">{session.email}</span>.
          Submissions are reviewed by THA staff before approval.
        </p>
      </div>
    </PageTransition>
  );
}
