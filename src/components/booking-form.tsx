"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Facility } from "@/db/schema";
import { cn, EVENT_TYPE_LABELS, formatMoney } from "@/lib/ui";
import { CountUp } from "@/components/motion-primitives";
import {
  nowHHMM,
  TimeField,
  timeOptionsForDay,
  todayLocalISO,
} from "@/components/time-field";

const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS);

type DayRow = {
  id: string;
  date: string;
  start: string;
  end: string;
};

type Props = {
  facility: Facility;
  defaultDate?: string;
  defaultStart?: string;
  defaultEnd?: string;
};

function newRow(over: Partial<DayRow> = {}): DayRow {
  return { id: crypto.randomUUID(), date: "", start: "", end: "", ...over };
}

export function BookingForm({ facility, defaultDate, defaultStart, defaultEnd }: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [eventType, setEventType] = useState("community");
  const [eventTitle, setEventTitle] = useState("");
  const [attendees, setAttendees] = useState("");
  const [rows, setRows] = useState<DayRow[]>(() => [
    newRow({ date: defaultDate ?? "", start: defaultStart ?? "", end: defaultEnd ?? "" }),
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateRow(id: string, patch: Partial<DayRow>) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (patch.date !== undefined && patch.date !== r.date) {
          const opts = timeOptionsForDay(facility.openingHours ?? [], next.date);
          if (next.start && !opts.from.includes(next.start)) next.start = "";
          if (next.end && !opts.to.includes(next.end)) next.end = "";
        }
        return next;
      })
    );
  }

  function removeRow(id: string) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  }

  const completeRows = rows.filter((r) => r.date && r.start && r.end);
  const estimate = completeRows.reduce((sum, r) => {
    const fee = computeEstimate(facility, `${r.date}T${r.start}`, `${r.date}T${r.end}`);
    return sum + (fee ?? 0);
  }, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const complete = rows.filter((r) => r.date && r.start && r.end);
    if (complete.length === 0) {
      setError("Add at least one day with a start and end time.");
      return;
    }
    if (complete.length < rows.length) {
      setError("Complete or remove the unfinished day row(s).");
      return;
    }
    if (complete.some((r) => r.end <= r.start)) {
      setError("End time must be after start time on every day.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityId: facility.id,
          eventType,
          eventTitle,
          expectedAttendees: attendees ? Number(attendees) : undefined,
          slots: complete.map((r) => ({
            startAt: `${r.date}T${r.start}`,
            endAt: `${r.date}T${r.end}`,
          })),
        }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          body?.message ?? body?.error ?? "Could not submit booking. Try again."
        );
        setSubmitting(false);
        return;
      }
      router.push(`/bookings/${body.bookingId}?created=1`);
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  const today = todayLocalISO();

  return (
    <form onSubmit={submit} className="space-y-7">
      <AnimatePresence>
        {error && (
          <motion.p
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? undefined : { opacity: 0, height: 0 }}
            className="banner banner-danger overflow-hidden"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {/* ---------- Days & times ---------- */}
      <fieldset>
        <div className="flex items-center justify-between gap-3">
          <legend className="text-sm font-semibold text-ink">
            Days &amp; times <span className="text-danger">*</span>
          </legend>
          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, newRow()])}
            className="btn btn-sm border-accent/40 bg-accent-soft text-accent-deep hover:bg-accent hover:text-white"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
            </svg>
            Add another day
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <AnimatePresence initial={false}>
            {rows.map((row, idx) => {
              const opts = timeOptionsForDay(facility.openingHours ?? [], row.date);
              const fromOptions =
                row.date === today
                  ? opts.from.filter((t) => t > nowHHMM())
                  : opts.from;
              const rowComplete = !!(row.date && row.start && row.end);

              return (
                <motion.div
                  key={row.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.97, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className={cn(
                    "relative rounded-[var(--radius)] border bg-surface-sunk p-4 transition-colors",
                    rowComplete
                      ? "border-accent/30 bg-accent-soft/30"
                      : "border-line"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                      <span
                        className={cn(
                          "tnum flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                          rowComplete
                            ? "bg-accent text-white"
                            : "bg-line text-ink-soft"
                        )}
                      >
                        {rowComplete ? "✓" : idx + 1}
                      </span>
                      Day {idx + 1}
                    </p>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="text-xs font-semibold text-muted underline-offset-2 transition-colors hover:text-danger hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="block">
                      <span className="field-label">
                        Date <span className="text-danger">*</span>
                      </span>
                      <input
                        type="date"
                        required
                        min={today}
                        value={row.date}
                        onChange={(e) => updateRow(row.id, { date: e.target.value })}
                        className="field tnum mt-1.5"
                      />
                    </label>
                    <label className="block">
                      <span className="field-label">
                        From <span className="text-danger">*</span>
                      </span>
                      <TimeField
                        aria-label={`Day ${idx + 1} from time`}
                        value={row.start}
                        onChange={(v) => {
                          const next = { ...row, start: v };
                          if (next.end && next.end <= v) next.end = "";
                          updateRow(row.id, next);
                        }}
                        options={fromOptions}
                        emptyMessage="No more times available today — choose a later date."
                        placeholder="Select start"
                      />
                    </label>
                    <label className="block">
                      <span className="field-label">
                        To <span className="text-danger">*</span>
                      </span>
                      <TimeField
                        aria-label={`Day ${idx + 1} end time`}
                        value={row.end}
                        onChange={(v) => updateRow(row.id, { end: v })}
                        options={opts.to}
                        minTime={row.start || undefined}
                        emptyMessage="No end times left after that start — start earlier or shorten the booking."
                        placeholder="Select end"
                      />
                    </label>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-muted">
          One booking covers all the days above — add a row for each day you
          need (e.g. training on Mon, Wed and Fri, each with its own times).
        </p>
      </fieldset>

      {/* ---------- Event details ---------- */}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Event type</span>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="field mt-1.5"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EVENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="field-label">
            Expected attendees <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            type="number"
            min={1}
            placeholder="e.g. 80"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            className="field tnum mt-1.5"
          />
        </label>
      </div>

      <label className="block">
        <span className="field-label">
          Event title <span className="text-danger">*</span>
        </span>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          placeholder="e.g. Neighbourhood football training"
          value={eventTitle}
          onChange={(e) => setEventTitle(e.target.value)}
          className="field mt-1.5"
        />
      </label>

      {/* ---------- Estimate ---------- */}
      <div className="relative overflow-hidden rounded-[var(--radius)] border border-accent/25 bg-gradient-to-br from-accent-soft/70 to-surface p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-accent/10 blur-2xl"
        />
        <div className="relative flex items-end justify-between gap-4">
          <div>
            <p className="section-label">Estimated fee</p>
            {completeRows.length > 0 && (
              <p className="mt-1 text-xs text-muted">
                {completeRows.length} {completeRows.length === 1 ? "day" : "days"}{" "}
                selected
              </p>
            )}
          </div>
          <p className="font-display text-3xl font-semibold tracking-tight text-accent-deep">
            {estimate > 0 ? (
              <CountUp
                key={estimate}
                value={estimate}
                prefix="TT$"
                decimals={estimate % 1 === 0 ? 0 : 2}
                duration={0.6}
              />
            ) : (
              <span className="text-muted">—</span>
            )}
          </p>
        </div>
        <p className="relative mt-3 text-xs leading-relaxed text-muted">
          {facility.depositAmount != null && (
            <>
              A deposit of{" "}
              <span className="tnum font-semibold text-ink-soft">
                {formatMoney(facility.depositAmount)}
              </span>{" "}
              is due at the Division of Community Development office once your
              booking is approved.{" "}
            </>
          )}
          Final fee confirmed on approval.
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary btn-lg btn-block"
      >
        {submitting ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
            />
            Submitting…
          </>
        ) : (
          <>
            {completeRows.length > 1
              ? `Submit booking request (${completeRows.length} days)`
              : "Submit booking request"}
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
          </>
        )}
      </button>
    </form>
  );
}

function computeEstimate(
  facility: Pick<Facility, "hourlyRate" | "halfDayRate" | "fullDayRate">,
  startISO: string,
  endISO: string
): number | null {
  const start = new Date(startISO);
  const end = new Date(endISO);
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  if (!(hours > 0)) return null;
  if (facility.fullDayRate && hours >= 8) return facility.fullDayRate;
  if (facility.halfDayRate && hours >= 4) return facility.halfDayRate;
  if (facility.hourlyRate) return Math.round(hours * facility.hourlyRate * 100) / 100;
  return null;
}
