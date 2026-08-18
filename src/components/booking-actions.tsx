"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BookingStatus } from "@/lib/bookings";
import { cn } from "@/lib/ui";

type Props = {
  bookingId: string;
  status: BookingStatus;
  role: "admin" | "staff" | "user";
  canReview: boolean;
  canCancel: boolean;
};

const REVIEW_ACTIONS: { to: BookingStatus; label: string; style: string }[] = [
  { to: "under_review", label: "Mark under review", style: "border border-line text-ink-soft hover:border-accent hover:text-accent-deep" },
  { to: "approved", label: "Approve", style: "bg-success text-white hover:opacity-90" },
  { to: "rejected", label: "Reject", style: "border border-danger/40 text-danger hover:bg-red-bg" },
  { to: "completed", label: "Mark completed", style: "border border-line text-ink-soft hover:border-accent hover:text-accent-deep" },
];

export function BookingActions({ bookingId, status, role, canReview, canCancel }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showReview =
    canReview &&
    status !== "cancelled" &&
    status !== "completed";

  async function act(to: BookingStatus) {
    setBusy(to);
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: to, note: note.trim() || undefined }),
    });
    const body = await res.json().catch(() => null);
    setBusy(null);
    if (!res.ok) {
      setError(body?.message ?? "Action failed. Try again.");
      return;
    }
    setNote("");
    router.refresh();
  }

  if (!showReview && !canCancel) return null;

  return (
    <div className="mt-8 rounded-[var(--radius)] border border-line bg-surface p-6">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
        Actions
      </h2>
      {error && (
        <p className="mt-3 rounded-[var(--radius-sm)] border border-danger/30 bg-red-bg px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {showReview && (
        <label className="mt-4 block">
          <span className="text-sm font-medium text-ink-soft">
            Staff note <span className="text-muted">(optional)</span>
          </span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason or instructions for the applicant"
            className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-line bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent"
          />
        </label>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {showReview &&
          REVIEW_ACTIONS.map((a) => (
            <button
              key={a.to}
              disabled={busy !== null}
              onClick={() => void act(a.to)}
              className={cn(
                "rounded-[var(--radius-sm)] px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                a.style
              )}
            >
              {busy === a.to ? "Working…" : a.label}
            </button>
          ))}
        {canCancel && status !== "cancelled" && (
          <button
            disabled={busy !== null}
            onClick={() => void act("cancelled")}
            className="rounded-[var(--radius-sm)] border border-danger/40 px-4 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-red-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy === "cancelled" ? "Cancelling…" : role === "user" ? "Cancel my booking" : "Cancel booking"}
          </button>
        )}
      </div>
    </div>
  );
}
