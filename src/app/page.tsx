import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities, type Facility } from "@/db/schema";
import { cn, FACILITY_TYPE_LABELS } from "@/lib/ui";
import { FacilityCard } from "@/components/facility-card";
import { FacilityGlyph } from "@/components/facility-glyph";
import { CountUp } from "@/components/motion-primitives";
import { PageTransition } from "@/components/page-transition";
import { SearchField } from "@/components/search-field";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; q?: string }>;
}) {
  const { type, q } = await searchParams;
  const all = await db
    .select()
    .from(facilities)
    .where(eq(facilities.active, true))
    .orderBy(asc(facilities.name));

  const query = q?.trim().toLowerCase();
  const filtered = all.filter((f) => {
    const matchesType = !type || f.type === type;
    const matchesQuery =
      !query ||
      [f.name, f.community, f.address, f.description].some((v) =>
        v?.toLowerCase().includes(query)
      );
    return matchesType && matchesQuery;
  });

  // Only offer filters for types that actually exist in the dataset, and show
  // how many of each there are.
  const countsByType = new Map<string, number>();
  for (const f of all) {
    countsByType.set(f.type, (countsByType.get(f.type) ?? 0) + 1);
  }
  const availableTypes = (
    Object.keys(FACILITY_TYPE_LABELS) as Facility["type"][]
  ).filter((t) => countsByType.has(t));

  const communities = [...new Set(all.map((f) => f.community).filter(Boolean))];
  const activeTypeLabel =
    type && type in FACILITY_TYPE_LABELS
      ? FACILITY_TYPE_LABELS[type as Facility["type"]]
      : null;

  return (
    <PageTransition>
      <div>
        <Hero
          facilityCount={all.length}
          communityCount={communities.length}
          typeCount={availableTypes.length}
          communities={communities}
        />

        <section id="venues" className="mx-auto max-w-6xl px-6 py-14">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  {activeTypeLabel ?? "Every venue"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  <span className="tnum font-semibold text-ink-soft">
                    {filtered.length}
                  </span>{" "}
                  {filtered.length === 1 ? "venue" : "venues"}
                  {query ? ` matching “${q}”` : ""}
                </p>
              </div>

              <form
                action="/"
                method="get"
                className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3"
              >
                {type && <input type="hidden" name="type" value={type} />}
                <SearchField
                  name="q"
                  defaultValue={q}
                  placeholder="Search name or community…"
                  aria-label="Search facilities"
                  className="w-full sm:w-80"
                />
                <button
                  type="submit"
                  className="btn btn-secondary h-11 w-full sm:w-auto sm:px-6"
                >
                  Search
                </button>
              </form>
            </div>

            {/* Type filters. A masked scroll rail on narrow screens; wraps to
                full height from md up so every filter is reachable. */}
            <div className="no-scrollbar fade-rail -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible md:[mask-image:none]">
              <Link
                href="/"
                className={cn("pill shrink-0", !type && "pill-active")}
              >
                All facilities
                <span className="tnum text-[11px] opacity-70">{all.length}</span>
              </Link>
              {availableTypes.map((t) => (
                <Link
                  key={t}
                  href={`/?type=${t}`}
                  className={cn("pill shrink-0", type === t && "pill-active")}
                >
                  <FacilityGlyph
                    type={t}
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.6}
                  />
                  {FACILITY_TYPE_LABELS[t]}
                  <span className="tnum text-[11px] opacity-70">
                    {countsByType.get(t)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((f, i) => (
                <FacilityCard key={f.id} facility={f} index={i} />
              ))}
            </div>
          ) : (
            <EmptyState hasQuery={!!query} />
          )}
        </section>
      </div>
    </PageTransition>
  );
}

function Hero({
  facilityCount,
  communityCount,
  typeCount,
  communities,
}: {
  facilityCount: number;
  communityCount: number;
  typeCount: number;
  communities: string[];
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden="true" className="aurora" />
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:radial-gradient(70%_60%_at_50%_0%,#000,transparent)]"
      />
      <div aria-hidden="true" className="grain absolute inset-0" />

      <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 sm:pt-24">
        <p className="eyebrow reveal-blur flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
          Tobago House of Assembly
        </p>

        <h1
          className="display-xl reveal-blur mt-5 max-w-3xl text-[2.6rem] sm:text-6xl lg:text-[4.25rem]"
          style={{ animationDelay: "80ms" }}
        >
          Every hall, ground and court in Tobago —{" "}
          <span className="text-gradient">bookable in minutes.</span>
        </h1>

        <p
          className="reveal-blur mt-6 max-w-xl text-[17px] leading-relaxed text-ink-soft"
          style={{ animationDelay: "160ms" }}
        >
          Browse the facilities the THA manages across the island, check live
          availability day by day, and submit your booking online. No queues,
          no paper forms.
        </p>

        <div
          className="reveal-blur mt-9 flex flex-wrap items-center gap-3"
          style={{ animationDelay: "240ms" }}
        >
          <Link href="#venues" className="btn btn-primary btn-lg">
            Explore venues
            <svg
              viewBox="0 0 16 16"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                d="M8 3v10m0 0 4-4m-4 4-4-4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link href="/bookings" className="btn btn-secondary btn-lg">
            My bookings
          </Link>
        </div>

        {/* Live counts from the dataset, ticking up as the hero settles. */}
        <dl
          className="reveal-blur mt-14 grid max-w-2xl grid-cols-3 gap-4 sm:gap-8"
          style={{ animationDelay: "320ms" }}
        >
          <Stat label="Facilities" value={facilityCount} />
          <Stat label="Communities" value={communityCount} />
          <Stat label="Venue types" value={typeCount} />
        </dl>
      </div>

      {communities.length > 6 && <CommunityTicker communities={communities} />}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="border-l-2 border-accent/25 pl-4">
      <dd className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        <CountUp value={value} />
      </dd>
      <dt className="section-label mt-1">{label}</dt>
    </div>
  );
}

/** Endless drift of community names — a quiet reminder of the island's reach. */
function CommunityTicker({ communities }: { communities: string[] }) {
  const strip = [...communities].sort();
  return (
    <div className="marquee-host relative overflow-hidden border-t border-line/70 bg-surface/50 py-3 backdrop-blur-sm">
      <div className="fade-rail">
        <div className="marquee gap-8">
          {/* Duplicated so the translateX(-50%) loop is seamless. */}
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center gap-8">
              {strip.map((c) => (
                <span
                  key={`${copy}-${c}`}
                  className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-muted"
                >
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-accent/50"
                  />
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="dot-grid mt-9 rounded-[var(--radius-lg)] border border-dashed border-line p-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-muted shadow-[var(--shadow-sm)]">
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 4.5 4.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="mt-5 font-display text-lg font-semibold">
        Nothing here yet
      </p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
        No facilities match {hasQuery ? "your search" : "this category"}. Try a
        broader term or browse everything.
      </p>
      <Link href="/" className="btn btn-secondary mt-6">
        Clear filters
      </Link>
    </div>
  );
}
