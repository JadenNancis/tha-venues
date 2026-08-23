"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/ui";

/** "08:00" (24h) → "08:00 AM" (12h, matching the design reference). */
export function formatTimeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h < 12 ? "AM" : "PM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Normalize a typed time into "HH:mm", or null when unparseable.
 * Accepts "9", "09:30", "6:45 PM", "6pm", "23:15".
 */
export function parseTimeInput(text: string): string | null {
  const m = text.trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const meridiem = m[3];
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (hour === 12) hour = meridiem === "am" ? 0 : 12;
    else if (meridiem === "pm") hour += 12;
  } else {
    if (hour > 23) return null;
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function todayLocalISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function hhmm(totalMinutes: number): string {
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

/**
 * Slot times for one day, from the facility's opening hours for that weekday.
 * `from` excludes the closing time (a zero-length slot is invalid); `to`
 * includes it so a booking can run right up to closing.
 */
export function timeOptionsForDay(
  openingHours: { dow: number; open: string; close: string }[],
  dateISO: string,
  stepMinutes = 15
): { from: string[]; to: string[] } {
  const dow = dateISO ? new Date(`${dateISO}T00:00:00`).getDay() : -1;
  const entry = openingHours.find((h) => h.dow === dow);
  const open = entry?.open ?? "08:00";
  const close = entry?.close ?? "18:00";
  const [oh, om] = open.split(":").map(Number);
  const [ch, cm] = close.split(":").map(Number);
  const startMin = (oh ?? 8) * 60 + (om ?? 0);
  const endMin = (ch ?? 18) * 60 + (cm ?? 0);
  const all: string[] = [];
  for (let t = startMin; t <= endMin; t += stepMinutes) {
    all.push(hhmm(t));
  }
  return { from: all.slice(0, -1), to: all };
}

/** Times across the whole day (e.g. for the admin availability editor). */
export function timeOptionsAllDay(stepMinutes = 15): { from: string[]; to: string[] } {
  const all: string[] = [];
  for (let t = 0; t < 24 * 60; t += stepMinutes) {
    all.push(hhmm(t));
  }
  return { from: all.slice(0, -1), to: all };
}

type TimeFieldProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  /** Options at or before this "HH:mm" are hidden (e.g. past times, or a To before From). */
  minTime?: string;
  placeholder?: string;
  /** Shown when no options remain after filtering by minTime. */
  emptyMessage?: string;
  "aria-label"?: string;
};

export function TimeField({
  id,
  value,
  onChange,
  options,
  minTime,
  placeholder = "Select time",
  emptyMessage = "No times available.",
  ...rest
}: TimeFieldProps) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  const isDisabled = (t: string) => (minTime ? t <= minTime : false);
  const visibleOptions = options.filter((t) => !isDisabled(t));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open) selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  function commit(text: string) {
    const parsed = parseTimeInput(text);
    if (parsed) onChange(parsed);
    setDraft(null);
    return parsed !== null;
  }

  function openPopup() {
    setDraft(value ? formatTimeLabel(value) : "");
    setOpen(true);
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="mt-1.5 relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-autocomplete="none"
          autoComplete="off"
          value={draft ?? (value ? formatTimeLabel(value) : "")}
          placeholder={placeholder}
          onFocus={(e) => {
            openPopup();
            e.target.select();
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            if (draft !== null) commit(draft);
            setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft !== null) commit(draft);
              setOpen(false);
            } else if (e.key === "Escape") {
              setDraft(null);
              setOpen(false);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className={cn("field tnum pr-9", !value && !draft && "text-muted")}
          {...rest}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center"
        >
          <svg
            viewBox="0 0 16 16"
            className={cn(
              "h-3.5 w-3.5 text-muted transition-transform",
              open && "rotate-180"
            )}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M3 6l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 origin-top animate-[pop-in_180ms_var(--ease-out-expo)] overflow-y-auto rounded-[var(--radius-sm)] border border-line bg-surface p-1 shadow-[var(--shadow-lg)]"
        >
          {visibleOptions.length === 0 && (
            <p className="px-3 py-3 text-sm text-muted">{emptyMessage}</p>
          )}
          {visibleOptions.map((t) => {
            const sel = value === t;
            return (
              <button
                key={t}
                ref={sel ? selectedRef : undefined}
                type="button"
                role="option"
                aria-selected={sel}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(t);
                  setDraft(null);
                  setOpen(false);
                }}
                className={cn(
                  "tnum block w-full rounded-md px-3 py-2 text-left text-sm transition-colors",
                  sel
                    ? "bg-gradient-to-r from-accent to-accent-deep font-semibold text-white"
                    : "text-ink-soft hover:bg-accent-soft hover:text-accent-deep"
                )}
              >
                {formatTimeLabel(t)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
