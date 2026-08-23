import type { BookingStatus } from "@/lib/bookings";
import type { Facility } from "@/db/schema";
import { BOOKING_STATUS_LABELS } from "@/data/venues";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export const FACILITY_TYPE_LABELS: Record<Facility["type"], string> = {
  multipurpose: "Multipurpose facility",
  recreation_ground: "Recreation ground",
  hard_court: "Hard court",
  play_park: "Play park",
  sporting_complex: "Sporting complex",
  hall: "Hall",
  community_centre: "Community centre",
  stadium: "Stadium",
  pavilion: "Pavilion",
  auditorium: "Auditorium",
  theatre: "Theatre",
  amphitheatre: "Amphitheatre",
  library: "Library",
  cultural_complex: "Cultural complex",
  government: "Government facility",
  aquatic: "Aquatic centre",
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  wedding: "Wedding",
  funeral: "Funeral",
  training: "Training",
  meeting: "Meeting",
  sports: "Sporting event",
  community: "Community event",
  other: "Other",
};

const STATUS_STYLES: Record<BookingStatus, string> = {
  submitted: "bg-amber-bg text-warn border-warn/30",
  under_review: "bg-accent-soft text-accent-deep border-accent/30",
  approved: "bg-green-bg text-success border-success/30",
  rejected: "bg-red-bg text-danger border-danger/30",
  cancelled: "bg-line/40 text-muted border-line",
  completed: "bg-line/40 text-muted border-line",
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
};

/**
 * Statuses where the request is still moving through the queue. These get a
 * pulsing dot so an at-a-glance scan separates "waiting on us" from "settled".
 */
const IN_FLIGHT: ReadonlySet<BookingStatus> = new Set([
  "submitted",
  "under_review",
]);

/**
 * Per-status accents for the admin kanban, drawn from the theme tokens rather
 * than raw Tailwind palette colours so the board matches the rest of the app.
 */
export const STATUS_TONE: Record<
  BookingStatus,
  { dot: string; bar: string; column: string; text: string }
> = {
  submitted: {
    dot: "bg-warn",
    bar: "border-l-warn",
    column: "border-warn/25 bg-amber-bg/50",
    text: "text-warn",
  },
  under_review: {
    dot: "bg-ocean",
    bar: "border-l-ocean",
    column: "border-ocean/25 bg-ocean/[0.06]",
    text: "text-ocean",
  },
  approved: {
    dot: "bg-success",
    bar: "border-l-success",
    column: "border-success/25 bg-green-bg/60",
    text: "text-success",
  },
  rejected: {
    dot: "bg-danger",
    bar: "border-l-danger",
    column: "border-danger/25 bg-red-bg/50",
    text: "text-danger",
  },
  cancelled: {
    dot: "bg-muted",
    bar: "border-l-muted",
    column: "border-line bg-surface-sunk/70",
    text: "text-muted",
  },
  completed: {
    dot: "bg-lagoon",
    bar: "border-l-lagoon",
    column: "border-lagoon/25 bg-lagoon/[0.06]",
    text: "text-lagoon",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: BookingStatus;
  className?: string;
}) {
  const live = IN_FLIGHT.has(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        STATUS_STYLES[status],
        className
      )}
    >
      <span
        className={cn(
          "relative h-1.5 w-1.5 rounded-full bg-current",
          live && "live-dot"
        )}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

// How confidently the THA makes the facility available for public booking
// (research-derived; see src/data/venues.ts).
const BOOKING_STATUS_STYLES: Record<
  NonNullable<Facility["bookingStatus"]>,
  string
> = {
  confirmed: "bg-green-bg text-success border-success/30",
  likely: "bg-accent-soft text-accent-deep border-accent/30",
  unverified: "bg-amber-bg text-warn border-warn/30",
  permission: "bg-red-bg text-danger border-danger/30",
  historical: "bg-line/40 text-muted border-line",
  component: "bg-line/40 text-muted border-line",
};

export function BookingStatusBadge({
  status,
}: {
  status: NonNullable<Facility["bookingStatus"]>;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        BOOKING_STATUS_STYLES[status]
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}

export function formatMoney(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return `TT$${amount.toLocaleString("en-TT", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
