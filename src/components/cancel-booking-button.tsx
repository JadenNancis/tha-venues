"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/ui";

export function CancelBookingButton({
  bookingId,
  compact = false,
}: {
  bookingId: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    if (!window.confirm("Cancel this booking request?")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.message ?? "Could not cancel the booking.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        compact ? "inline-flex items-start" : "items-start sm:items-end"
      )}
    >
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
      <button
        type="button"
        disabled={busy}
        onClick={() => void cancel()}
        className="btn btn-danger btn-sm"
      >
        {busy ? "Cancelling…" : "Cancel booking"}
      </button>
    </div>
  );
}
