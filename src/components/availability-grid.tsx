"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/ui";

type Slot = { start: string; end: string; free: boolean };
type DaySlots = { date: string; slots: Slot[] };

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + n);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function AvailabilityGrid({
  facilityId,
  facilitySlug,
}: {
  facilityId: string;
  facilitySlug: string;
}) {
  const [days, setDays] = useState<DaySlots[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<{ date: string; start: string; end: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const from = todayISO();
      const to = addDays(from, 7);
      const res = await fetch(
        `/api/availability?facilityId=${encodeURIComponent(facilityId)}&from=${from}&to=${to}`
      );
      if (cancelled) return;
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.message ?? "Could not load availability.");
        setDays(null);
        return;
      }
      setDays(body.slots as DaySlots[]);
      setError(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [facilityId, refreshKey]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">
          Availability — next 7 days
        </h2>
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="rounded-[var(--radius-sm)] border border-line px-3 py-1.5 text-sm text-ink-soft transition-colors hover:border-accent hover:text-accent-deep"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-[var(--radius)] border border-danger/30 bg-red-bg px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {!days && !error && (
        <p className="mt-4 text-sm text-muted">Loading availability…</p>
      )}

      {days && days.length === 0 && (
        <p className="mt-4 text-sm text-muted">No availability to show.</p>
      )}

      {days && days.length > 0 && (
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {days.map((day) => (
            <div
              key={day.date}
              className="rounded-[var(--radius)] border border-line bg-surface p-5"
            >
              <p className="eyebrow">{formatDay(day.date)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {day.slots.map((slot) => {
                  const isSelected =
                    selected?.date === day.date && selected.start === slot.start;
                  return (
                    <button
                      key={slot.start}
                      disabled={!slot.free}
                      onClick={() =>
                        setSelected(
                          isSelected
                            ? null
                            : { date: day.date, start: slot.start, end: slot.end }
                        )
                      }
                      className={cn(
                        "tnum rounded-[var(--radius-sm)] border px-2 py-1.5 text-xs transition-colors",
                        slot.free
                          ? isSelected
                            ? "border-accent bg-accent text-white"
                            : "border-line bg-background text-ink-soft hover:border-accent hover:text-accent-deep"
                          : "cursor-not-allowed border-line/50 bg-line/30 text-muted/50 line-through"
                      )}
                    >
                      {slot.start}–{slot.end}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="mt-8 rounded-[var(--radius)] border border-accent/30 bg-accent-soft p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow text-accent-deep">Selected slot</p>
              <p className="mt-1 text-lg font-semibold text-accent-deep">
                {formatDay(selected.date)} · {selected.start}–{selected.end}
              </p>
            </div>
            <a
              href={`/facilities/${facilitySlug}/book?date=${selected.date}&start=${selected.start}&end=${selected.end}`}
              className="rounded-[var(--radius-sm)] bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-deep"
            >
              Continue to booking
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
