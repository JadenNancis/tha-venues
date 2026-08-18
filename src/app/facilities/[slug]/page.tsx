import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { AvailabilityGrid } from "@/components/availability-grid";
import { getCachedSession } from "@/lib/auth";
import { BOOKABLE_FACILITY_STATUSES } from "@/lib/bookings";
import { BookingStatusBadge, formatMoney, FACILITY_TYPE_LABELS } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function FacilityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const facility = await db
    .select()
    .from(facilities)
    .where(eq(facilities.slug, slug))
    .limit(1)
    .then((r) => r[0]);

  if (!facility || !facility.active) notFound();

  const session = await getCachedSession().catch(() => null);
  const bookable = facility.bookingStatus != null && BOOKABLE_FACILITY_STATUSES.has(facility.bookingStatus);
  const openingHours = (facility.openingHours ?? []) as { dow: number; open: string; close: string }[];
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hoursByDow = dows.map((label, dow) => ({
    label,
    hours: openingHours.find((h) => h.dow === dow),
  }));

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-accent-deep">
          Facilities
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink-soft">{facility.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="reveal">
          <p className="eyebrow">{FACILITY_TYPE_LABELS[facility.type]}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {facility.name}
            </h1>
            {facility.bookingStatus && (
              <BookingStatusBadge status={facility.bookingStatus} />
            )}
          </div>
          <p className="mt-2 text-sm text-muted">
            {facility.address} · {facility.community}
            {facility.indoorOutdoor && ` · ${facility.indoorOutdoor === "both" ? "Indoor & outdoor" : facility.indoorOutdoor === "indoor" ? "Indoor" : "Outdoor"}`}
          </p>
          {facility.description && (
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft">
              {facility.description}
            </p>
          )}
          {facility.researchNotes && (
            <p className="mt-4 max-w-2xl rounded-[var(--radius)] border border-warn/30 bg-amber-bg px-4 py-3 text-sm text-warn">
              {facility.researchNotes}
            </p>
          )}

          {facility.amenities && facility.amenities.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
                Amenities
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {facility.amenities.map((a) => (
                  <li
                    key={a}
                    className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink-soft"
                  >
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {facility.sources && facility.sources.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
                Sources
              </h2>
              <ul className="mt-3 space-y-1 text-sm">
                {facility.sources.map((src) => (
                  <li key={src}>
                    <a
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent-deep underline-offset-2 hover:underline"
                    >
                      {new URL(src).host.replace(/^www\./, "")}
                      <span className="text-muted"> — {new URL(src).pathname.split("/").filter(Boolean).pop()}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
              Opening hours
            </h2>
            <dl className="mt-3 grid max-w-sm grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {hoursByDow.map(({ label, hours }) => (
                <div key={label} className="flex items-center justify-between border-b border-line/60 pb-1.5">
                  <dt className="text-ink-soft">{label}</dt>
                  <dd className="tnum text-muted">
                    {hours ? `${hours.open} – ${hours.close}` : "Closed"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <aside className="reveal h-fit rounded-[var(--radius)] border border-line bg-surface p-6" style={{ animationDelay: "80ms" }}>
          <h2 className="text-sm font-semibold tracking-tight">Rates</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {facility.hourlyRate != null && (
              <div className="flex items-center justify-between">
                <dt className="text-muted">Hourly</dt>
                <dd className="tnum font-medium">{formatMoney(facility.hourlyRate)}</dd>
              </div>
            )}
            {facility.halfDayRate != null && (
              <div className="flex items-center justify-between">
                <dt className="text-muted">Half day</dt>
                <dd className="tnum font-medium">{formatMoney(facility.halfDayRate)}</dd>
              </div>
            )}
            {facility.fullDayRate != null && (
              <div className="flex items-center justify-between">
                <dt className="text-muted">Full day</dt>
                <dd className="tnum font-medium">{formatMoney(facility.fullDayRate)}</dd>
              </div>
            )}
            {facility.depositAmount != null && (
              <div className="flex items-center justify-between border-t border-line pt-3">
                <dt className="text-muted">Deposit</dt>
                <dd className="tnum font-medium">{formatMoney(facility.depositAmount)}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            {facility.bookingNoticeDays} day(s) notice required · bookable up
            to {facility.maxAdvanceDays} days ahead. Deposits are payable at
            the THA Division of Community Development office.
          </p>

          {facility.bookingAuthority && (
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-muted">
                Book through
              </h3>
              <p className="mt-2 text-sm font-medium text-ink">{facility.bookingAuthority}</p>
              {facility.bookingPhone && (
                <p className="mt-1 text-sm text-ink-soft">{facility.bookingPhone}</p>
              )}
              {facility.bookingEmail && (
                <p className="mt-1 text-sm text-ink-soft">{facility.bookingEmail}</p>
              )}
            </div>
          )}

          {bookable ? (
            <Link
              href={session ? `/facilities/${facility.slug}/book` : "/login"}
              className="mt-5 block rounded-[var(--radius-sm)] bg-accent px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-accent-deep"
            >
              {session ? "Book this facility" : "Sign in to book"}
            </Link>
          ) : (
            <p className="mt-5 rounded-[var(--radius-sm)] border border-line bg-background px-4 py-3 text-xs leading-relaxed text-muted">
              {facility.bookingStatus === "permission"
                ? "This is a THA official facility — use is by permission only. Contact the booking authority above."
                : facility.bookingStatus === "component"
                  ? "This is a component of a larger facility. Contact the booking authority above to enquire."
                  : "Booking is not yet confirmed for this facility. Contact the booking authority above to enquire."}
            </p>
          )}
        </aside>
      </div>

      {bookable && (
        <section className="mt-16">
          <AvailabilityGrid facilityId={facility.id} facilitySlug={facility.slug} />
        </section>
      )}
    </div>
  );
}
