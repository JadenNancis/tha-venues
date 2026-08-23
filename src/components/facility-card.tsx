"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import type { Facility } from "@/db/schema";
import { cn, FACILITY_TYPE_LABELS, formatMoney } from "@/lib/ui";
import { FacilityArt } from "@/components/facility-art";
import { FacilityGlyph } from "@/components/facility-glyph";
import { TiltCard } from "@/components/motion-primitives";

type CardFacility = Pick<
  Facility,
  | "id"
  | "slug"
  | "name"
  | "type"
  | "community"
  | "description"
  | "capacity"
  | "halfDayRate"
  | "fullDayRate"
>;

export function FacilityCard({
  facility,
  index = 0,
}: {
  facility: CardFacility;
  index?: number;
}) {
  const rate = facility.halfDayRate ?? facility.fullDayRate;
  const rateLabel =
    facility.fullDayRate && !facility.halfDayRate ? "full day" : "half day";

  return (
    <Link
      href={`/facilities/${facility.slug}`}
      // Tags the navigation so page content slides left on the way in.
      transitionTypes={["nav-forward"]}
      className="group reveal-scroll block [perspective:1000px]"
      style={{ animationDelay: `${Math.min(index, 5) * 45}ms` }}
    >
      {/* flex column so the rate/CTA footer sits on the baseline of every
          card in a row, regardless of description length. */}
      <TiltCard className="card card-lg card-lift flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[16/10] shrink-0 overflow-hidden">
          {/* Same `name` as the hero on the detail page, so the artwork
              physically travels between the two routes. */}
          <ViewTransition
            name={`venue-art-${facility.slug}`}
            share="morph"
            default="none"
          >
            <div className="absolute inset-0 transition-transform duration-[700ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]">
              <FacilityArt slug={facility.slug} type={facility.type} />
            </div>
          </ViewTransition>

          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/22 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-md">
            <FacilityGlyph
              type={facility.type}
              className="h-3.5 w-3.5"
              strokeWidth={1.8}
            />
            {FACILITY_TYPE_LABELS[facility.type]}
          </span>

          {facility.capacity != null && (
            <span className="tnum absolute bottom-3 right-3 rounded-full bg-black/28 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/20 backdrop-blur-md">
              {facility.capacity.toLocaleString()} capacity
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h2 className="font-display text-[17px] font-semibold leading-snug tracking-tight text-ink transition-colors duration-300 group-hover:text-accent-deep">
            {facility.name}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted">
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path
                d="M8 14.5s5-4.2 5-8a5 5 0 0 0-10 0c0 3.8 5 8 5 8Z"
                strokeLinejoin="round"
              />
              <circle cx="8" cy="6.4" r="1.7" />
            </svg>
            {facility.community}
          </p>

          {facility.description && (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-soft">
              {facility.description}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line-soft pt-4 text-sm">
            <span className="tnum font-semibold text-accent-deep">
              {formatMoney(rate)}
              <span className="ml-1 text-xs font-normal text-muted">
                {rate != null ? rateLabel : ""}
              </span>
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold text-accent",
                "translate-x-0 transition-transform duration-300 group-hover:translate-x-0.5"
              )}
            >
              View
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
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
            </span>
          </div>
        </div>
      </TiltCard>
    </Link>
  );
}
