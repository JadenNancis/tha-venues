import type { BookingStatus } from "@/lib/bookings";
import { cn } from "@/lib/ui";

/**
 * The happy-path lifecycle of a booking, as a stepper.
 *
 * Rejected and cancelled bookings leave the path, so rather than pretending
 * they're a step we render the stage they stopped at plus a terminal marker.
 */
const STEPS: { status: BookingStatus; label: string; hint: string }[] = [
  { status: "submitted", label: "Submitted", hint: "Request received" },
  { status: "under_review", label: "Under review", hint: "THA staff checking" },
  { status: "approved", label: "Approved", hint: "Venue confirmed" },
  { status: "completed", label: "Completed", hint: "Event took place" },
];

const TERMINAL: Partial<Record<BookingStatus, { label: string; hint: string }>> = {
  rejected: { label: "Rejected", hint: "Request declined" },
  cancelled: { label: "Cancelled", hint: "Booking withdrawn" },
};

export function BookingProgress({ status }: { status: BookingStatus }) {
  const terminal = TERMINAL[status];
  // A terminal booking got at least as far as review before it stopped.
  const activeIndex = terminal
    ? 1
    : STEPS.findIndex((s) => s.status === status);

  return (
    <ol className="flex items-start" aria-label="Booking progress">
      {STEPS.map((step, i) => {
        const done = !terminal && i < activeIndex;
        const current = !terminal && i === activeIndex;
        const isTerminalSlot = !!terminal && i === activeIndex + 1;
        const label = isTerminalSlot ? terminal.label : step.label;
        const hint = isTerminalSlot ? terminal.hint : step.hint;
        const stopped = isTerminalSlot;
        const reached = done || current || stopped;

        return (
          <li key={step.status} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              {/* Leading connector */}
              <span
                aria-hidden="true"
                className={cn(
                  "h-0.5 flex-1 rounded-full transition-colors",
                  i === 0
                    ? "bg-transparent"
                    : reached
                      ? stopped
                        ? status === "rejected"
                          ? "bg-danger/40"
                          : "bg-muted/40"
                        : "bg-accent"
                      : "bg-line"
                )}
              />

              <span
                className={cn(
                  "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-all",
                  done && "border-accent bg-accent text-white",
                  current &&
                    "border-accent bg-surface text-accent-deep shadow-[var(--shadow-glow)]",
                  stopped &&
                    (status === "rejected"
                      ? "border-danger bg-danger text-white"
                      : "border-muted bg-muted text-white"),
                  !reached && "border-line bg-surface text-muted"
                )}
              >
                {done ? (
                  <svg
                    viewBox="0 0 16 16"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path
                      d="m3.5 8.5 3 3 6-7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : stopped ? (
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                  </svg>
                ) : (
                  i + 1
                )}

                {/* The step the booking is sitting on breathes, so an
                    in-progress request never looks stalled. */}
                {current && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-accent animate-[pulse-ring_2.4s_var(--ease-out-soft)_infinite]"
                  />
                )}
              </span>

              {/* Trailing connector */}
              <span
                aria-hidden="true"
                className={cn(
                  "h-0.5 flex-1 rounded-full transition-colors",
                  i === STEPS.length - 1
                    ? "bg-transparent"
                    : done
                      ? "bg-accent"
                      : "bg-line"
                )}
              />
            </div>

            <p
              className={cn(
                "mt-2 text-center text-[11px] font-semibold leading-tight sm:text-xs",
                reached ? "text-ink" : "text-muted"
              )}
            >
              {label}
            </p>
            <p className="mt-0.5 hidden text-center text-[10px] leading-tight text-muted sm:block">
              {hint}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
