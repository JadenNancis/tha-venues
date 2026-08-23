"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { Booking, BookingSlot, Facility, User } from "@/db/schema";
import type { BookingStatus } from "@/lib/bookings";
import { cn, STATUS_LABELS, STATUS_TONE, StatusBadge, formatMoney } from "@/lib/ui";
import { BookingActions } from "@/components/booking-actions";
import { Collapse } from "@/components/motion-primitives";
import { FacilityGlyph } from "@/components/facility-glyph";

type QueueRow = {
  booking: Booking;
  facility: Facility;
  user: User;
  slots: BookingSlot[];
};

const CANCELLABLE = ["submitted", "under_review", "approved"] as const;

// Mirrors BOOKING_STATUSES order in src/lib/bookings.ts without pulling the
// server-side bookings module (and its DB dependency) into the client bundle.
const QUEUE_STATUSES: BookingStatus[] = [
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "cancelled",
  "completed",
];

function fmtDate(iso: Date): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function fmtSlot(slot: BookingSlot): string {
  const s = new Date(slot.startAt);
  const e = new Date(slot.endAt);
  const date = s.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = (d: Date) =>
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${date} · ${time(s)} – ${time(e)}`;
}

export function AdminQueue({
  rows,
  role,
}: {
  rows: QueueRow[];
  role: "admin" | "staff";
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function toggle(id: string) {
    setExpandedId((cur) => (cur === id ? null : id));
  }

  return (
    <div className="no-scrollbar mt-8 flex items-start gap-4 overflow-x-auto pb-4">
      {QUEUE_STATUSES.map((status) => {
        const items = rows.filter((r) => r.booking.status === status);
        const tone = STATUS_TONE[status];
        return (
          <section
            key={status}
            aria-label={`${STATUS_LABELS[status]} bookings`}
            className={cn(
              "flex w-[300px] shrink-0 flex-col rounded-[var(--radius-lg)] border p-3",
              tone.column
            )}
          >
            <div className="flex items-center gap-2 px-1 pb-3">
              <span className={cn("h-2 w-2 rounded-full", tone.dot)} />
              <h3 className="text-sm font-bold tracking-tight text-ink">
                {STATUS_LABELS[status]}
              </h3>
              <span className="tnum ml-auto rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-bold text-muted shadow-[var(--shadow-xs)]">
                {items.length}
              </span>
            </div>

            <div className="space-y-2">
              {items.map((row) => (
                <BookingCard
                  key={row.booking.id}
                  row={row}
                  role={role}
                  isOpen={expandedId === row.booking.id}
                  onToggle={() => toggle(row.booking.id)}
                />
              ))}
              {items.length === 0 && (
                <p className="rounded-[var(--radius-sm)] border border-dashed border-line px-3 py-5 text-center text-xs text-muted">
                  No bookings
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function BookingCard({
  row,
  role,
  isOpen,
  onToggle,
}: {
  row: QueueRow;
  role: "admin" | "staff";
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { booking, facility, user, slots } = row;
  const reduce = useReducedMotion();
  const tone = STATUS_TONE[booking.status];
  const cancellable = (CANCELLABLE as readonly string[]).includes(booking.status);

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={cn(
          "w-full rounded-[var(--radius-sm)] border border-l-[3px] bg-surface p-3 text-left shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]",
          tone.bar,
          isOpen ? "border-line ring-2 ring-accent/25" : "border-line"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-bold text-ink">{user.name}</p>
          <motion.svg
            viewBox="0 0 16 16"
            animate={{ rotate: isOpen ? 90 : 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.22, ease: "easeOut" }}
            className="h-3.5 w-3.5 shrink-0 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="m6 4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        </div>

        <p className="tnum mt-0.5 font-mono text-[11px] text-muted">
          {booking.reference}
        </p>
        <p className="mt-1 truncate text-xs text-ink-soft">{booking.eventTitle}</p>

        <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-muted">
          <FacilityGlyph
            type={facility.type}
            className="h-3 w-3 shrink-0"
            strokeWidth={1.8}
          />
          <span className="truncate">{facility.name}</span>
        </p>

        <div className="mt-2 flex items-center justify-between gap-2">
          <StatusBadge status={booking.status} />
          <span className="tnum whitespace-nowrap text-[10px] font-medium text-muted">
            {fmtDate(booking.startAt)}
            {slots.length > 1 && ` · ${slots.length} days`}
          </span>
        </div>
      </button>

      <Collapse open={isOpen}>
        <div className="mt-1.5 rounded-[var(--radius-sm)] border border-line bg-surface-sunk p-3">
          <p className="section-label">Slots</p>
          <div className="mt-1.5 space-y-1">
            {slots.map((slot) => (
              <p key={slot.id} className="tnum text-xs text-ink-soft">
                {fmtSlot(slot)}
              </p>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-xs">
            <span className="text-muted">Estimated fee</span>
            <span className="tnum font-bold text-accent-deep">
              {formatMoney(booking.feeAmount)}
            </span>
          </div>
          <Link
            href={`/bookings/${booking.id}?from=admin`}
            transitionTypes={["nav-forward"]}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent-deep underline-offset-2 hover:underline"
          >
            View full booking
            <svg
              viewBox="0 0 16 16"
              className="h-3 w-3"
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

          <BookingActions
            bookingId={booking.id}
            status={booking.status}
            role={role}
            canReview
            canCancel={cancellable}
          />
        </div>
      </Collapse>
    </>
  );
}
