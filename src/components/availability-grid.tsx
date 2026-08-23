"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Facility } from "@/db/schema";
import { cn } from "@/lib/ui";
import { BookingForm } from "@/components/booking-form";
import { formatTimeLabel } from "@/components/time-field";

type Slot = { start: string; end: string; free: boolean };
type DaySlots = { date: string; slots: Slot[] };

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type DayState = "available" | "unavailable" | "closed" | "past";

function toLocalISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayISO(): string {
  return toLocalISO(new Date());
}

function formatDayFull(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function dayState(dateISO: string, day: DaySlots | undefined): DayState {
  if (dateISO < todayISO()) return "past";
  if (!day || day.slots.length === 0) return "closed";
  return day.slots.some((s) => s.free) ? "available" : "unavailable";
}

const CELL_STYLES: Record<DayState, string> = {
  available:
    "bg-green-bg text-success ring-1 ring-inset ring-success/20 hover:ring-success/50 hover:shadow-[var(--shadow-sm)]",
  unavailable:
    "bg-red-bg text-danger ring-1 ring-inset ring-danger/15 hover:ring-danger/40",
  closed: "bg-surface-sunk text-muted/70 ring-1 ring-inset ring-line",
  // Faint but still a filled cell, so the month keeps its grid shape.
  past: "bg-surface-sunk/45 text-muted/40",
};

export function AvailabilityGrid({
  facility,
  signedIn,
}: {
  facility: Facility;
  signedIn: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [days, setDays] = useState<Record<string, DaySlots> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const fromISO = toLocalISO(new Date(year, month, 1));
  const toISO = toLocalISO(new Date(year, month + 1, 0));
  const startDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const today = todayISO();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch(
        `/api/availability?facilityId=${encodeURIComponent(facility.id)}&from=${fromISO}&to=${toISO}`
      );
      const body = await res.json().catch(() => null);
      if (cancelled) return;
      if (!res.ok) {
        setError(body?.message ?? "Could not load availability.");
        setDays({});
        return;
      }
      const map: Record<string, DaySlots> = {};
      for (const d of (body.slots ?? []) as DaySlots[]) map[d.date] = d;
      setDays(map);
      setError(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [facility.id, fromISO, toISO, refreshKey]);

  function goToMonth(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    setDays(null);
    setSelectedDate(null);
    setShowForm(false);
  }

  function refresh() {
    setRefreshKey((k) => k + 1);
    setDays(null);
    setSelectedDate(null);
    setShowForm(false);
  }

  function selectDay(dateISO: string) {
    setSelectedDate(dateISO === selectedDate ? null : dateISO);
    setShowForm(false);
  }

  function startBooking() {
    if (!signedIn) {
      router.push(`/login?next=/facilities/${facility.slug}`);
      return;
    }
    setShowForm(true);
  }

  const selected = selectedDate ? days?.[selectedDate] : undefined;
  const state = selectedDate ? dayState(selectedDate, selected) : null;
  const hasAnySlots = days && Object.keys(days).length > 0;
  const canStart = state === "available";
  const freeSlots = selected?.slots.filter((s) => s.free) ?? [];

  // Month-level summary: a single number that tells you whether it's worth
  // scanning the grid at all.
  const openDayCount = days
    ? Object.keys(days).filter(
        (d) => d >= today && dayState(d, days[d]) === "available"
      ).length
    : null;

  const monthLabel = new Date(year, month, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            Availability
          </h2>
          <p className="mt-1 text-sm text-muted">
            {openDayCount === null ? (
              "Checking the calendar…"
            ) : openDayCount > 0 ? (
              <>
                <span className="tnum font-semibold text-success">
                  {openDayCount}
                </span>{" "}
                {openDayCount === 1 ? "day" : "days"} open in {monthLabel} — pick
                one to book.
              </>
            ) : (
              <>Nothing open in {monthLabel}. Try the next month.</>
            )}
          </p>
        </div>
        <button onClick={refresh} className="btn btn-secondary btn-sm">
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path
              d="M13.5 8a5.5 5.5 0 1 1-1.9-4.2M13.5 2v3h-3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Refresh
        </button>
      </div>

      {error && <p className="banner banner-danger mt-4">{error}</p>}

      {/* Fixed tracks rather than 1fr: an aspect-square day grid grows with
          its container, and on a wide monitor that turns into huge cells. */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,460px)_300px]">
        {/* ---------- Calendar ---------- */}
        <div className="card card-lg p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold tracking-tight">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-1.5">
              <MonthButton
                label="Previous month"
                disabled={isCurrentMonth}
                onClick={() =>
                  goToMonth(
                    month === 0 ? year - 1 : year,
                    month === 0 ? 11 : month - 1
                  )
                }
                path="M9.5 3 5 8l4.5 5"
              />
              <MonthButton
                label="Next month"
                onClick={() =>
                  goToMonth(
                    month === 11 ? year + 1 : year,
                    month === 11 ? 0 : month + 1
                  )
                }
                path="M6.5 3 11 8l-4.5 5"
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((dow) => (
              <div
                key={dow}
                className="pb-1 text-center text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                {dow}
              </div>
            ))}

            {Array.from({ length: startDow }).map((_, i) => (
              <div key={`lead-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dateISO = `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
              const cellState = dayState(dateISO, days?.[dateISO]);
              const isSelected = selectedDate === dateISO;
              const isToday = dateISO === today;
              const dayFree =
                days?.[dateISO]?.slots.filter((s) => s.free).length ?? 0;

              // No data yet: shimmer placeholders rather than a spinner, so
              // the grid keeps its shape and nothing jumps on load.
              if (!days) {
                return (
                  <div
                    key={dateISO}
                    className="shimmer aspect-square rounded-[var(--radius-sm)] bg-surface-sunk"
                    style={{ animationDelay: `${i * 18}ms` }}
                  />
                );
              }

              return (
                <motion.button
                  key={dateISO}
                  type="button"
                  disabled={cellState === "past"}
                  onClick={() => selectDay(dateISO)}
                  aria-pressed={isSelected}
                  aria-label={`${formatDayFull(dateISO)} — ${
                    cellState === "available"
                      ? `available, ${dayFree} slot${dayFree === 1 ? "" : "s"} free`
                      : cellState === "unavailable"
                        ? "fully booked"
                        : cellState === "past"
                          ? "past"
                          : "closed"
                  }`}
                  initial={reduce ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 500,
                          damping: 28,
                          delay: i * 0.012,
                        }
                  }
                  whileHover={
                    reduce || cellState === "past" ? undefined : { scale: 1.09 }
                  }
                  whileTap={
                    reduce || cellState === "past" ? undefined : { scale: 0.94 }
                  }
                  className={cn(
                    "tnum relative flex aspect-square items-center justify-center rounded-[var(--radius-sm)] text-sm font-semibold transition-shadow",
                    CELL_STYLES[cellState],
                    cellState !== "past" && "cursor-pointer",
                    isSelected &&
                      "!bg-gradient-to-br !from-accent !to-accent-deep !text-white !ring-0 shadow-[var(--shadow-glow)]"
                  )}
                >
                  {i + 1}

                  {/* Today marker */}
                  {isToday && !isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[var(--radius-sm)] ring-2 ring-accent"
                    />
                  )}

                  {/* Slot-density dots: a quick read on how much of the day
                      is still free without opening it. */}
                  {cellState === "available" && !isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 flex gap-[2px]"
                    >
                      {Array.from({
                        length: Math.min(3, Math.ceil(dayFree / 4)),
                      }).map((_, d) => (
                        <span
                          key={d}
                          className="h-[3px] w-[3px] rounded-full bg-success/60"
                        />
                      ))}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line-soft pt-4 text-xs text-muted">
            <LegendKey className="bg-green-bg ring-success/40" label="Available" />
            <LegendKey className="bg-red-bg ring-danger/40" label="Fully booked" />
            <LegendKey className="bg-surface-sunk ring-line" label="Closed" />
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[4px] ring-2 ring-accent" />
              Today
            </span>
          </div>
        </div>

        {/* ---------- Selected day ---------- */}
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <AnimatePresence mode="wait" initial={false}>
            {selectedDate ? (
              <motion.div
                key={selectedDate}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="card card-lg p-5"
              >
                <p className="section-label">Selected day</p>
                <h3 className="font-display mt-1.5 text-lg font-semibold leading-snug tracking-tight">
                  {formatDayFull(selectedDate)}
                </h3>

                {canStart ? (
                  <>
                    <p className="mt-3 text-sm text-ink-soft">
                      <span className="tnum font-semibold text-success">
                        {freeSlots.length}
                      </span>{" "}
                      free {freeSlots.length === 1 ? "slot" : "slots"} available.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {freeSlots.slice(0, 12).map((s) => (
                        <span
                          key={s.start}
                          className="tnum rounded-md bg-green-bg px-2 py-1 text-[11px] font-semibold text-success ring-1 ring-inset ring-success/20"
                        >
                          {formatTimeLabel(s.start)}
                        </span>
                      ))}
                      {freeSlots.length > 12 && (
                        <span className="rounded-md px-2 py-1 text-[11px] font-medium text-muted">
                          +{freeSlots.length - 12} more
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-muted">
                    {state === "unavailable"
                      ? "Fully booked — pick a day shown in green."
                      : "No published hours for this day — pick a day shown in green."}
                  </p>
                )}

                <button
                  type="button"
                  onClick={startBooking}
                  disabled={!canStart}
                  className="btn btn-primary btn-block mt-5"
                >
                  {signedIn ? "Start booking" : "Sign in to start booking"}
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="prompt"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                className="dot-grid rounded-[var(--radius-lg)] border border-dashed border-line p-6 text-center"
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-accent shadow-[var(--shadow-xs)]">
                  <svg
                    viewBox="0 0 20 20"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <rect x="2.5" y="4" width="15" height="13.5" rx="2" />
                    <path d="M2.5 8h15M6.5 2.5V5M13.5 2.5V5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="mt-3 text-sm font-semibold text-ink-soft">
                  Pick a date
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Choose any green day to see its free time slots and start a
                  booking.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {days && !hasAnySlots && !error && (
        <p className="mt-4 text-sm text-muted">
          This facility has no published opening hours for this month — contact
          the managing office to arrange a booking.
        </p>
      )}

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="card card-lg mt-8 max-w-3xl p-6 sm:p-8"
          >
            <BookingForm
              facility={facility}
              defaultDate={selectedDate ?? undefined}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MonthButton({
  label,
  onClick,
  path,
  disabled,
}: {
  label: string;
  onClick: () => void;
  path: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-line bg-surface text-ink-soft transition-all duration-200 hover:-translate-y-px hover:border-accent hover:text-accent-deep hover:shadow-[var(--shadow-sm)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:translate-y-0 disabled:hover:border-line disabled:hover:shadow-none"
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d={path} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function LegendKey({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-3 w-3 rounded-[4px] ring-1", className)} />
      {label}
    </span>
  );
}
