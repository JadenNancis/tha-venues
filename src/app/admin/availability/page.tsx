import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { AvailabilityEditor } from "@/components/availability-editor";
import { PageTransition } from "@/components/page-transition";

export const dynamic = "force-dynamic";

export default async function AdminAvailabilityPage() {
  try {
    await requireRole("admin", "staff");
  } catch {
    redirect("/login");
  }

  const venueList = await db
    .select({
      id: facilities.id,
      name: facilities.name,
      community: facilities.community,
    })
    .from(facilities)
    .where(eq(facilities.active, true))
    .orderBy(asc(facilities.name));

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              THA staff
            </p>
            <h1 className="display-xl mt-3 text-4xl">Venue availability</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
              Block or reopen time slots per venue. Blocks show red on the public
              calendar; re-opened slots show green. Booked slots always stay
              blocked.
            </p>
          </div>
          <Link
            href="/admin"
            transitionTypes={["nav-back"]}
            className="btn btn-secondary"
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
            Back to booking queue
          </Link>
        </div>

        <AvailabilityEditor facilities={venueList} />
      </div>
    </PageTransition>
  );
}
