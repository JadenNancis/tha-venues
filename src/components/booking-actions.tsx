"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  { to: "under_review", label: "Mark under review", style: "btn-secondary" },
  { to: "approved", label: "Approve", style: "btn-success" },
  { to: "rejected", label: "Reject", style: "btn-danger" },
  { to: "completed", label: "Mark completed", style: "btn-secondary" },
];

export function BookingActions({
  bookingId,
  status,
  role,
  canReview,
  canCancel,
}: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showReview = canReview && status !== "cancelled" && status !== "completed";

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
    <div className="card card-lg mt-6 p-5 sm:p-6">
      <h2 className="section-label">Actions</h2>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? undefined : { opacity: 0, height: 0 }}
            className="banner banner-danger mt-3 overflow-hidden"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {showReview && (
        <label className="mt-4 block">
          <span className="field-label">
            Staff note <span className="font-normal text-muted">(optional)</span>
          </span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason or instructions for the applicant"
            className="field mt-1.5 resize-y"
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
              className={cn("btn", a.style)}
            >
              {busy === a.to ? (
                <>
                  <Spinner />
                  Working…
                </>
              ) : (
                a.label
              )}
            </button>
          ))}

        {canCancel && status !== "cancelled" && (
          <button
            disabled={busy !== null}
            onClick={() => void act("cancelled")}
            className="btn btn-danger"
          >
            {busy === "cancelled" ? (
              <>
                <Spinner />
                Cancelling…
              </>
            ) : role === "user" ? (
              "Cancel my booking"
            ) : (
              "Cancel booking"
            )}
          </button>
        )}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current"
    />
  );
}
