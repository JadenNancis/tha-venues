"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { AvailabilityOverride, Closure, Facility } from "@/db/schema";
import { cn } from "@/lib/ui";
import { TimeField, timeOptionsAllDay } from "@/components/time-field";

type EditorProps = {
  facilities: Pick<Facility, "id" | "name" | "community">[];
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatWindow(o: { startAt: Date; endAt: Date }): string {
  const s = new Date(o.startAt);
  const e = new Date(o.endAt);
  const date = s.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const times = `${s.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} – ${e.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  return `${date} · ${times}`;
}

function formatClosure(c: { fromDate: Date; toDate: Date }): string {
  // toDate is stored exclusive (day after the last closed day).
  const last = new Date(c.toDate);
  last.setDate(last.getDate() - 1);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return `${fmt(new Date(c.fromDate))} – ${fmt(last)}`;
}

export function AvailabilityEditor({ facilities }: EditorProps) {
  const reduce = useReducedMotion();
  const [facilityId, setFacilityId] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [overrides, setOverrides] = useState<AvailabilityOverride[] | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [closureFrom, setClosureFrom] = useState("");
  const [closureTo, setClosureTo] = useState("");
  const [closureReason, setClosureReason] = useState("");
  const [closures, setClosures] = useState<Closure[] | null>(null);

  async function fetchOverrides(id: string): Promise<AvailabilityOverride[]> {
    const res = await fetch(`/api/admin/availability?facilityId=${encodeURIComponent(id)}`);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(body?.message ?? "Could not load overrides.");
    }
    return body.overrides as AvailabilityOverride[];
  }

  async function fetchClosures(id: string): Promise<Closure[]> {
    const res = await fetch(`/api/admin/closures?facilityId=${encodeURIComponent(id)}`);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(body?.message ?? "Could not load closures.");
    }
    return body.closures as Closure[];
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [ov, cl] = await Promise.all([
          fetchOverrides(facilityId),
          fetchClosures(facilityId),
        ]);
        if (!cancelled) {
          setOverrides(ov);
          setClosures(cl);
        }
      } catch (e) {
        if (!cancelled) {
          setOverrides([]);
          setClosures([]);
          setMessage({
            kind: "error",
            text: e instanceof Error ? e.message : "Could not load availability.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [facilityId]);

  async function apply(action: "available" | "unavailable") {
    if (!facilityId) {
      setMessage({ kind: "error", text: "Choose a venue first." });
      return;
    }
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityId,
          action,
          startAt: `${date}T${start}`,
          endAt: `${date}T${end}`,
          reason: reason.trim() || undefined,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({
          kind: "error",
          text: body?.message ?? "Could not update availability.",
        });
        return;
      }
      const label = action === "unavailable" ? "marked unavailable" : "marked available";
      setMessage({
        kind: "ok",
        text: `${formatWindow({
          startAt: new Date(`${date}T${start}`),
          endAt: new Date(`${date}T${end}`),
        })} ${label} — it now shows ${
          action === "unavailable" ? "red" : "green"
        } on the public calendar.`,
      });
      setReason("");
      try {
        setOverrides(await fetchOverrides(facilityId));
      } catch {
        // Keep the current list; the success message already explains the change.
      }
    } catch {
      setMessage({ kind: "error", text: "Network error. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function removeOverride(id: string) {
    setBusy("delete");
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/availability?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setMessage({ kind: "error", text: "Could not remove the block." });
        return;
      }
      setOverrides((prev) => (prev ?? []).filter((o) => o.id !== id));
      setMessage({ kind: "ok", text: "Block removed." });
    } catch {
      setMessage({ kind: "error", text: "Network error. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function addClosure() {
    if (!facilityId) {
      setMessage({ kind: "error", text: "Choose a venue first." });
      return;
    }
    setBusy("closure-add");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/closures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityId,
          fromDate: closureFrom,
          toDate: closureTo,
          reason: closureReason.trim(),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({
          kind: "error",
          text: body?.message ?? "Could not add the closure.",
        });
        return;
      }
      setMessage({
        kind: "ok",
        text: "Closure added — the venue shows as closed for those days.",
      });
      setClosureFrom("");
      setClosureTo("");
      setClosureReason("");
      setClosures(await fetchClosures(facilityId));
    } catch {
      setMessage({ kind: "error", text: "Network error. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function removeClosure(id: string) {
    setBusy("closure-remove");
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/closures?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setMessage({ kind: "error", text: "Could not remove the closure." });
        return;
      }
      setClosures((prev) => (prev ?? []).filter((c) => c.id !== id));
      setMessage({ kind: "ok", text: "Closure removed." });
    } catch {
      setMessage({ kind: "error", text: "Network error. Try again." });
    } finally {
      setBusy(null);
    }
  }

  const formComplete = facilityId && date && start && end && end > start;
  const closureComplete =
    facilityId && closureFrom && closureTo && closureReason.trim().length >= 2;
  const today = todayISO();

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      {/* ---------- Edit availability ---------- */}
      <section className="card card-lg reveal p-6">
        <h2 className="section-label">Edit availability</h2>

        <label className="mt-4 block">
          <span className="field-label">
            Venue <span className="text-danger">*</span>
          </span>
          <select
            value={facilityId}
            onChange={(e) => {
              setFacilityId(e.target.value);
              setOverrides(null);
              setClosures(null);
              setMessage(null);
            }}
            className="field mt-1.5"
          >
            <option value="">Choose a venue…</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} — {f.community}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">
              Date <span className="text-danger">*</span>
            </span>
            <input
              type="date"
              required
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="field tnum mt-1.5"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="field-label">
                Start <span className="text-danger">*</span>
              </span>
              <TimeField
                aria-label="Availability start time"
                value={start}
                onChange={(v) => setStart(v)}
                options={timeOptionsAllDay().from}
                placeholder="Select start"
              />
            </label>
            <label className="block">
              <span className="field-label">
                End <span className="text-danger">*</span>
              </span>
              <TimeField
                aria-label="Availability end time"
                value={end}
                onChange={(v) => setEnd(v)}
                options={timeOptionsAllDay().to}
                minTime={start || undefined}
                emptyMessage="No end times left after that start — pick an earlier start."
                placeholder="Select end"
              />
            </label>
          </div>
        </div>

        <label className="mt-4 block">
          <span className="field-label">
            Reason <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            type="text"
            maxLength={300}
            placeholder="e.g. Maintenance, private event"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="field mt-1.5"
          />
        </label>

        <AnimatePresence>
          {message && (
            <motion.p
              initial={reduce ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduce ? undefined : { opacity: 0, height: 0 }}
              className={cn(
                "banner mt-4 overflow-hidden",
                message.kind === "ok" ? "banner-success" : "banner-danger"
              )}
              role="status"
            >
              {message.text}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!formComplete || busy !== null}
            onClick={() => apply("unavailable")}
            className="btn btn-lg bg-danger text-white shadow-[var(--shadow-sm)] hover:brightness-110"
          >
            {busy === "unavailable" ? "Applying…" : "Mark unavailable"}
          </button>
          <button
            type="button"
            disabled={!formComplete || busy !== null}
            onClick={() => apply("available")}
            className="btn btn-success btn-lg"
          >
            {busy === "available" ? "Applying…" : "Mark available"}
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-ink-soft">Unavailable</span> blocks
          the slot and shows it red on the public calendar (bookings are
          rejected).{" "}
          <span className="font-semibold text-ink-soft">Available</span> reopens a
          slot you blocked, showing it green again — it never frees a slot with an
          existing booking.
        </p>
      </section>

      {/* ---------- Blocked windows ---------- */}
      <section
        className="card card-lg reveal p-6"
        style={{ animationDelay: "70ms" }}
      >
        <h2 className="section-label">Unavailable windows</h2>
        {!facilityId ? (
          <EditorHint>Choose a venue to see its blocked windows.</EditorHint>
        ) : !overrides ? (
          <EditorHint>Loading…</EditorHint>
        ) : overrides.length === 0 ? (
          <EditorHint>
            No unavailable windows — every published slot shows green.
          </EditorHint>
        ) : (
          <ul className="mt-4 space-y-2">
            <AnimatePresence initial={false}>
              {overrides.map((o) => (
                <motion.li
                  key={o.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: 12, height: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-danger/20 bg-red-bg/50 px-4 py-3"
                >
                  <div className="min-w-0 text-sm">
                    <p className="tnum font-semibold text-ink-soft">
                      {formatWindow(o)}
                    </p>
                    {o.reason && (
                      <p className="mt-0.5 text-xs text-muted">{o.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => removeOverride(o.id)}
                    aria-label="Remove this block"
                    className="btn btn-secondary btn-sm shrink-0 hover:border-danger hover:text-danger"
                  >
                    Remove
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {/* ---------- Closures ---------- */}
      <section
        className="card card-lg reveal p-6 lg:col-span-2"
        style={{ animationDelay: "140ms" }}
      >
        <h2 className="section-label">Facility closures</h2>
        <p className="mt-1.5 text-sm text-muted">
          Close the whole venue for one or more days — e.g. maintenance or EBC
          use. Closures override any slots on those days.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="field-label">
              From <span className="text-danger">*</span>
            </span>
            <input
              type="date"
              required
              min={today}
              value={closureFrom}
              onChange={(e) => setClosureFrom(e.target.value)}
              className="field tnum mt-1.5"
            />
          </label>
          <label className="block">
            <span className="field-label">
              To <span className="text-danger">*</span>
            </span>
            <input
              type="date"
              required
              min={closureFrom || today}
              value={closureTo}
              onChange={(e) => setClosureTo(e.target.value)}
              className="field tnum mt-1.5"
            />
          </label>
          <label className="block sm:col-span-2 lg:col-span-1">
            <span className="field-label">
              Reason <span className="text-danger">*</span>
            </span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={300}
              placeholder="e.g. Annual maintenance"
              value={closureReason}
              onChange={(e) => setClosureReason(e.target.value)}
              className="field mt-1.5"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              disabled={!closureComplete || busy !== null}
              onClick={addClosure}
              className="btn btn-block border-accent/40 bg-accent-soft text-accent-deep hover:bg-accent hover:text-white"
            >
              {busy === "closure-add" ? "Adding…" : "Add closure"}
            </button>
          </div>
        </div>

        {!facilityId ? (
          <EditorHint>Choose a venue to manage its closures.</EditorHint>
        ) : !closures ? (
          <EditorHint>Loading…</EditorHint>
        ) : closures.length === 0 ? (
          <EditorHint>No closures scheduled.</EditorHint>
        ) : (
          <ul className="mt-4 space-y-2">
            <AnimatePresence initial={false}>
              {closures.map((c) => (
                <motion.li
                  key={c.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: 12, height: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start justify-between gap-3 rounded-[var(--radius-sm)] border border-line bg-surface-sunk px-4 py-3"
                >
                  <div className="min-w-0 text-sm">
                    <p className="tnum font-semibold text-ink-soft">
                      {formatClosure(c)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{c.reason}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => removeClosure(c.id)}
                    aria-label="Remove this closure"
                    className="btn btn-secondary btn-sm shrink-0 hover:border-danger hover:text-danger"
                  >
                    Remove
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </div>
  );
}

function EditorHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-[var(--radius-sm)] border border-dashed border-line px-4 py-4 text-sm text-muted">
      {children}
    </p>
  );
}
