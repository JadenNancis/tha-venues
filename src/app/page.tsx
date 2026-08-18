import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { cn, FACILITY_TYPE_LABELS, formatMoney } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const all = await db
    .select()
    .from(facilities)
    .where(eq(facilities.active, true))
    .orderBy(asc(facilities.name));

  const types = Object.keys(FACILITY_TYPE_LABELS) as (keyof typeof FACILITY_TYPE_LABELS)[];
  const filtered = type && type in FACILITY_TYPE_LABELS
    ? all.filter((f) => f.type === type)
    : all;

  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="eyebrow reveal">Tobago House of Assembly</p>
          <h1 className="reveal mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ animationDelay: "60ms" }}>
            Community &amp; sporting facilities, bookable in minutes.
          </h1>
          <p className="reveal mt-4 max-w-xl text-base text-ink-soft" style={{ animationDelay: "120ms" }}>
            Browse halls, grounds, courts and complexes managed by the THA
            across Tobago, check live availability, and submit your booking
            online — no queues, no paper forms.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              !type
                ? "border-accent bg-accent text-white"
                : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"
            )}
          >
            All facilities
          </Link>
          {types.map((t) => (
            <Link
              key={t}
              href={`/?type=${t}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                type === t
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"
              )}
            >
              {FACILITY_TYPE_LABELS[t]}
            </Link>
          ))}
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((f, i) => (
            <Link
              key={f.id}
              href={`/facilities/${f.slug}`}
              className="reveal group flex flex-col rounded-[var(--radius)] border border-line bg-surface p-6 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <p className="eyebrow">{FACILITY_TYPE_LABELS[f.type]}</p>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-ink group-hover:text-accent-deep">
                {f.name}
              </h2>
              <p className="mt-1 text-sm text-muted">{f.community}</p>
              <p className="mt-3 line-clamp-2 text-sm text-ink-soft">
                {f.description}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
                <span className="text-muted">
                  {f.capacity ? `${f.capacity.toLocaleString()} capacity` : "Capacity TBC"}
                </span>
                <span className="tnum font-medium text-accent-deep">
                  {formatMoney(f.halfDayRate ?? f.fullDayRate)} {f.fullDayRate && !f.halfDayRate ? "full day" : "half day"}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="mt-8 rounded-[var(--radius)] border border-dashed border-line p-12 text-center text-muted">
            No facilities in this category yet.
          </div>
        )}
      </section>
    </div>
  );
}
