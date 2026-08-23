import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { AvailabilityGrid } from "@/components/availability-grid";
import { getCachedSession } from "@/lib/auth";
import { BOOKABLE_FACILITY_STATUSES } from "@/lib/bookings";
import { BookingStatusBadge, formatMoney, FACILITY_TYPE_LABELS } from "@/lib/ui";
import { FacilityArt } from "@/components/facility-art";
import { FacilityGlyph } from "@/components/facility-glyph";
import { PageTransition } from "@/components/page-transition";

export const dynamic = "force-dynamic";

const DOW_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  const bookable =
    facility.bookingStatus != null &&
    BOOKABLE_FACILITY_STATUSES.has(facility.bookingStatus);
  const openingHours = (facility.openingHours ?? []) as {
    dow: number;
    open: string;
    close: string;
  }[];

  const hasAnyRate =
    facility.hourlyRate != null ||
    facility.halfDayRate != null ||
    facility.fullDayRate != null;

  const indoorLabel =
    facility.indoorOutdoor === "both"
      ? "Indoor & outdoor"
      : facility.indoorOutdoor === "indoor"
        ? "Indoor"
        : facility.indoorOutdoor === "outdoor"
          ? "Outdoor"
          : null;

  return (
    <PageTransition>
      <div>
        {/* ---------- Hero ---------- */}
        <section className="relative">
          <div className="mx-auto max-w-6xl px-6 pt-8">
            <nav className="flex items-center gap-2 text-sm text-muted">
              <Link
                href="/"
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
                Facilities
              </Link>
              <span aria-hidden="true">/</span>
              <span className="truncate text-ink-soft">{facility.name}</span>
            </nav>

            {/* The artwork travels here from the card on the browse grid. */}
            <div className="relative mt-5 overflow-hidden rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)]">
              <ViewTransition
                name={`venue-art-${facility.slug}`}
                share="morph"
                default="none"
              >
                <div className="relative h-[260px] sm:h-[340px] lg:h-[400px]">
                  <FacilityArt
                    slug={facility.slug}
                    type={facility.type}
                    variant="hero"
                  />
                </div>
              </ViewTransition>

              {/* Scrim keeps the overlaid title legible on every palette. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-9">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white ring-1 ring-inset ring-white/30 backdrop-blur-md">
                    <FacilityGlyph
                      type={facility.type}
                      className="h-3.5 w-3.5"
                      strokeWidth={1.8}
                    />
                    {FACILITY_TYPE_LABELS[facility.type]}
                  </span>
                  {indoorLabel && (
                    <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-md">
                      {indoorLabel}
                    </span>
                  )}
                </div>

                <h1 className="display-xl mt-4 max-w-3xl text-3xl text-white drop-shadow-sm sm:text-5xl">
                  {facility.name}
                </h1>

                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/85">
                  {/* Some records store the community as the address; don't
                      repeat it back to the reader. */}
                  {facility.address && facility.address !== facility.community && (
                    <>
                      <span>{facility.address}</span>
                      <span aria-hidden="true" className="text-white/45">
                        ·
                      </span>
                    </>
                  )}
                  <span className="font-medium">{facility.community}</span>
                  {facility.capacity != null && (
                    <>
                      <span aria-hidden="true" className="text-white/45">
                        ·
                      </span>
                      <span className="tnum">
                        {facility.capacity.toLocaleString()} capacity
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Body ---------- */}
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
            <div className="min-w-0">
              {facility.bookingStatus && (
                <div className="reveal">
                  <BookingStatusBadge status={facility.bookingStatus} />
                </div>
              )}

              {facility.description && (
                <p className="reveal mt-5 max-w-2xl text-[17px] leading-relaxed text-ink-soft">
                  {facility.description}
                </p>
              )}

              {facility.researchNotes && (
                <div className="banner banner-warn reveal-scroll mt-6 max-w-2xl">
                  <p className="section-label text-warn/80">Research note</p>
                  <p className="mt-1.5">{facility.researchNotes}</p>
                </div>
              )}

              {facility.amenities && facility.amenities.length > 0 && (
                <section className="reveal-scroll mt-10">
                  <h2 className="section-label">Amenities</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {facility.amenities.map((a) => (
                      <li key={a} className="pill text-sm">
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3.5 w-3.5 text-accent"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path
                            d="m3.5 8.5 3 3 6-7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {a}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="reveal-scroll mt-10">
                <h2 className="section-label">Opening hours</h2>
                <OpeningHoursChart hours={openingHours} />
              </section>

              {facility.sources && facility.sources.length > 0 && (
                <section className="reveal-scroll mt-10">
                  <h2 className="section-label">Sources</h2>
                  <ul className="mt-4 space-y-2 text-sm">
                    {facility.sources.map((src) => (
                      <li key={src}>
                        <a
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-baseline gap-1.5 text-accent-deep underline-offset-2 hover:underline"
                        >
                          {new URL(src).host.replace(/^www\./, "")}
                          <span className="text-muted">
                            {" "}
                            — {new URL(src).pathname.split("/").filter(Boolean).pop()}
                          </span>
                          <svg
                            viewBox="0 0 16 16"
                            className="h-3 w-3 shrink-0 self-center text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            aria-hidden="true"
                          >
                            <path
                              d="M5.5 10.5l5-5m0 0H6.8m3.7 0v3.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* ---------- Rates / CTA ---------- */}
            <aside className="lg:sticky lg:top-24 lg:h-fit">
              <div className="card card-lg reveal overflow-hidden">
                <div
                  aria-hidden="true"
                  className="h-1 bg-gradient-to-r from-accent-bright via-accent to-accent-deep"
                />
                <div className="p-6">
                  <h2 className="font-display text-lg font-semibold tracking-tight">
                    Rates
                  </h2>

                  <dl className="mt-4 space-y-0.5 text-sm">
                    {!hasAnyRate && (
                      <p className="rounded-[var(--radius-sm)] border border-dashed border-line px-3 py-2.5 text-xs text-muted">
                        No published rates for this venue — confirm pricing with
                        the booking authority below.
                      </p>
                    )}
                    <RateRow label="Hourly" amount={facility.hourlyRate} />
                    <RateRow label="Half day" amount={facility.halfDayRate} />
                    <RateRow label="Full day" amount={facility.fullDayRate} />
                    {facility.depositAmount != null && (
                      <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                        <dt className="text-muted">Deposit</dt>
                        <dd className="tnum font-semibold text-ink">
                          {formatMoney(facility.depositAmount)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <p className="mt-4 text-xs leading-relaxed text-muted">
                    <span className="tnum">{facility.bookingNoticeDays}</span>{" "}
                    day(s) notice required · bookable up to{" "}
                    <span className="tnum">{facility.maxAdvanceDays}</span> days
                    ahead. Deposits are payable at the THA Division of Community
                    Development office.
                  </p>

                  {facility.bookingAuthority && (
                    <div className="mt-5 rounded-[var(--radius-sm)] bg-surface-sunk p-4">
                      <h3 className="section-label">Book through</h3>
                      <p className="mt-2 text-sm font-semibold text-ink">
                        {facility.bookingAuthority}
                      </p>
                      {facility.bookingPhone && (
                        <a
                          href={`tel:${facility.bookingPhone.replace(/\s/g, "")}`}
                          className="tnum mt-1 block text-sm text-accent-deep hover:underline"
                        >
                          {facility.bookingPhone}
                        </a>
                      )}
                      {facility.bookingEmail && (
                        <a
                          href={`mailto:${facility.bookingEmail}`}
                          className="mt-0.5 block break-all text-sm text-accent-deep hover:underline"
                        >
                          {facility.bookingEmail}
                        </a>
                      )}
                    </div>
                  )}

                  {bookable ? (
                    <Link
                      href={
                        session
                          ? `/facilities/${facility.slug}/book`
                          : `/login?next=/facilities/${facility.slug}`
                      }
                      transitionTypes={["nav-forward"]}
                      className="btn btn-primary btn-lg btn-block mt-5"
                    >
                      {session ? "Book this facility" : "Sign in to book"}
                      <svg
                        viewBox="0 0 16 16"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 8h9m0 0-3.4-3.4M12 8l-3.4 3.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>
                  ) : (
                    <p className="mt-5 rounded-[var(--radius-sm)] border border-line bg-surface-sunk px-4 py-3 text-xs leading-relaxed text-muted">
                      {facility.bookingStatus === "permission"
                        ? "This is a THA official facility — use is by permission only. Contact the booking authority above."
                        : facility.bookingStatus === "component"
                          ? "This is a component of a larger facility. Contact the booking authority above to enquire."
                          : "Booking is not yet confirmed for this facility. Contact the booking authority above to enquire."}
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </div>

          {bookable && (
            <section className="mt-16">
              <AvailabilityGrid facility={facility} signedIn={!!session} />
            </section>
          )}
        </div>
      </div>
    </PageTransition>
  );
}

function RateRow({
  label,
  amount,
}: {
  label: string;
  amount: number | null | undefined;
}) {
  if (amount == null) return null;
  return (
    <div className="flex items-center justify-between rounded-[var(--radius-sm)] px-1 py-2 transition-colors hover:bg-accent-soft/50">
      <dt className="text-muted">{label}</dt>
      <dd className="tnum font-semibold text-ink">{formatMoney(amount)}</dd>
    </div>
  );
}

/**
 * Weekly opening hours as a 24-hour timeline per day.
 *
 * A bar chart answers "when is this place actually open?" far faster than a
 * column of time ranges, and it makes closed days obvious at a glance.
 */
function OpeningHoursChart({
  hours,
}: {
  hours: { dow: number; open: string; close: string }[];
}) {
  function toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  const rows = DOW_LABELS.map((label, dow) => {
    const entry = hours.find((h) => h.dow === dow);
    if (!entry) return { label, entry: null, left: 0, width: 0 };
    const start = toMinutes(entry.open);
    const end = toMinutes(entry.close);
    return {
      label,
      entry,
      left: (start / 1440) * 100,
      width: Math.max(((end - start) / 1440) * 100, 1.5),
    };
  });

  // Nothing published at all reads as a data gap, not a venue that never
  // opens — say so rather than showing seven empty tracks.
  if (hours.length === 0) {
    return (
      <p className="mt-4 max-w-xl rounded-[var(--radius)] border border-dashed border-line px-4 py-4 text-sm text-muted">
        No opening hours published for this venue yet. Contact the booking
        authority to confirm when it&apos;s available.
      </p>
    );
  }

  return (
    <div className="card mt-4 max-w-xl p-5">
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={row.label} className="flex items-center gap-3">
            <span className="w-9 shrink-0 text-xs font-semibold text-ink-soft">
              {row.label}
            </span>
            <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-surface-sunk">
              {/* Midday marker, so bars can be read without axis labels. */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-1/2 w-px bg-line"
              />
              {row.entry && (
                <span
                  className="absolute inset-y-0 rounded-md bg-gradient-to-r from-accent to-accent-bright shadow-[var(--shadow-xs)]"
                  style={{
                    left: `${row.left}%`,
                    width: `${row.width}%`,
                    // Bars wipe outward in sequence as the card reveals.
                    animation: `pop-in 420ms var(--ease-out-expo) ${i * 45}ms both`,
                  }}
                />
              )}
            </div>
            <span className="tnum w-[104px] shrink-0 text-right text-xs text-muted">
              {row.entry ? `${row.entry.open} – ${row.entry.close}` : "Closed"}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between border-t border-line-soft pt-2 text-[10px] font-medium text-muted">
        <span>12 AM</span>
        <span>12 PM</span>
        <span>12 AM</span>
      </div>
    </div>
  );
}
