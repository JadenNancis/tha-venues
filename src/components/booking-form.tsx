"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Facility } from "@/db/schema";
import { EVENT_TYPE_LABELS, formatMoney } from "@/lib/ui";

const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS);

type Props = {
  facility: Facility;
  defaultDate?: string;
  defaultStart?: string;
  defaultEnd?: string;
};

export function BookingForm({ facility, defaultDate, defaultStart, defaultEnd }: Props) {
  const router = useRouter();
  const [eventType, setEventType] = useState("community");
  const [eventTitle, setEventTitle] = useState("");
  const [attendees, setAttendees] = useState("");
  const [date, setDate] = useState(defaultDate ?? "");
  const [start, setStart] = useState(defaultStart ?? "");
  const [end, setEnd] = useState(defaultEnd ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
          startAt: `${date}T${start}`,
          endAt: `${date}T${end}`,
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

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && (
        <p className="rounded-[var(--radius)] border border-danger/30 bg-red-bg px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-ink-soft">Date</span>
          <input
            type="date"
            required
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-medium text-ink-soft">Start</span>
            <input
              type="time"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink-soft">End</span>
            <input
              type="time"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
            />
          </label>
        </div>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Event type</span>
        <select
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        >
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {EVENT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium text-ink-soft">Event title</span>
        <input
          type="text"
          required
          minLength={2}
          maxLength={120}
          placeholder="e.g. Neighbourhood football training"
          value={eventTitle}
          onChange={(e) => setEventTitle(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-ink-soft">
          Expected attendees <span className="text-muted">(optional)</span>
        </span>
        <input
          type="number"
          min={1}
          placeholder="e.g. 80"
          value={attendees}
          onChange={(e) => setAttendees(e.target.value)}
          className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
        />
      </label>

      <div className="rounded-[var(--radius)] border border-line bg-background p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-ink-soft">Estimated fee</span>
          <span className="tnum font-semibold text-accent-deep">
            {start && end && date
              ? formatMoney(
                  computeEstimate(facility, `${date}T${start}`, `${date}T${end}`)
                )
              : "—"}
          </span>
        </div>
        <p className="mt-2 text-xs text-muted">
          {facility.depositAmount != null && (
            <>
              A deposit of {formatMoney(facility.depositAmount)} is due at the
              Division of Community Development office once your booking is
              approved.{" "}
            </>
          )}
          Final fee confirmed on approval.
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-[var(--radius-sm)] bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Submitting…" : "Submit booking request"}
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
