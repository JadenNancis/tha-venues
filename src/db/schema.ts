import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// Shared timestamp helper: SQLite stores unix ms.
export const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
};

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  role: text("role", { enum: ["admin", "staff", "user"] })
    .notNull()
    .default("user"),
  // Identity layer integration (TobagoID/OIDC). Single pluggable point.
  identityProvider: text("identity_provider", {
    enum: ["local", "tobagoid", "oidc"],
  })
    .notNull()
    .default("local"),
  identitySubject: text("identity_subject"),
  phone: text("phone"),
  // Admin-assigned duty station for staff (e.g. "Scarborough")
  station: text("station"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const facilities = sqliteTable("facilities", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  type: text("type", {
    enum: [
      "multipurpose",
      "recreation_ground",
      "hard_court",
      "play_park",
      "sporting_complex",
      "hall",
      "community_centre",
      "stadium",
      "pavilion",
      "auditorium",
      "theatre",
      "amphitheatre",
      "library",
      "cultural_complex",
      "government",
      "aquatic",
    ],
  }).notNull(),
  description: text("description"),
  address: text("address").notNull(),
  community: text("community").notNull(),
  indoorOutdoor: text("indoor_outdoor", {
    enum: ["indoor", "outdoor", "both"],
  }),
  // How confidently the facility can actually be booked by the public.
  // Research-derived; see src/data/venues.ts for the evidence per venue.
  bookingStatus: text("booking_status", {
    enum: [
      "confirmed", // THA publishes a booking route
      "likely", // public facility; booking handled by owning division
      "unverified", // facility confirmed; private hire needs confirmation
      "permission", // government/official facility; approval required
      "historical", // in THA records; current status unverified
      "component", // pavilion/court/etc. within a larger facility
    ],
  }),
  // THA division that administers bookings for this facility.
  bookingAuthority: text("booking_authority"),
  bookingPhone: text("booking_phone"),
  bookingEmail: text("booking_email"),
  // Evidence URLs backing the record.
  sources: text("sources", { mode: "json" }).$type<string[]>(),
  researchNotes: text("research_notes"),
  // Capacity / scale
  capacity: integer("capacity"),
  // Pricing (TTD). null = free / apply directly.
  hourlyRate: real("hourly_rate"),
  halfDayRate: real("half_day_rate"),
  fullDayRate: real("full_day_rate"),
  depositAmount: real("deposit_amount"),
  // Booking windows
  bookingNoticeDays: integer("booking_notice_days").notNull().default(3),
  maxAdvanceDays: integer("max_advance_days").notNull().default(90),
  // Amenities as JSON array of strings.
  amenities: text("amenities", { mode: "json" }).$type<string[]>(),
  // Operating slots: JSON array { dow: 0-6, open, close }.
  openingHours: text("opening_hours", { mode: "json" }).$type<
    { dow: number; open: string; close: string }[]
  >(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

// Externally-maintained closures: maintenance, EBC use, etc.
export const closures = sqliteTable("closures", {
  id: text("id").primaryKey(),
  facilityId: text("facility_id")
    .notNull()
    .references(() => facilities.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  fromDate: integer("from_date", { mode: "timestamp" }).notNull(),
  toDate: integer("to_date", { mode: "timestamp" }).notNull(),
  ...timestamps,
});

// Admin-marked unavailable windows for a facility (maintenance, private hire,
// offline bookings). Only "unavailable" windows are stored; the "available"
// action removes/contracts them so a booked slot can never be re-opened.
export const availabilityOverrides = sqliteTable("availability_overrides", {
  id: text("id").primaryKey(),
  facilityId: text("facility_id")
    .notNull()
    .references(() => facilities.id, { onDelete: "cascade" }),
  startAt: integer("start_at", { mode: "timestamp" }).notNull(),
  endAt: integer("end_at", { mode: "timestamp" }).notNull(),
  reason: text("reason"),
  createdById: text("created_by_id").references(() => users.id),
  ...timestamps,
});

export const bookings = sqliteTable("bookings", {
  id: text("id").primaryKey(),
  reference: text("reference").notNull().unique(), // e.g. THA-BK-000123
  facilityId: text("facility_id")
    .notNull()
    .references(() => facilities.id),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  // Purpose / event details
  eventType: text("event_type").notNull(), // wedding, funeral, training, meeting, sports, other
  eventTitle: text("event_title").notNull(),
  expectedAttendees: integer("expected_attendees"),
  // Slot window: earliest start / latest end across all slots (display cache).
  startAt: integer("start_at", { mode: "timestamp" }).notNull(),
  endAt: integer("end_at", { mode: "timestamp" }).notNull(),
  // Commercial detail
  rateApplied: real("rate_applied"),
  feeAmount: real("fee_amount"),
  depositPaid: real("deposit_paid").notNull().default(0),
  // Workflow state
  status: text("status", {
    enum: [
      "submitted",
      "under_review",
      "approved",
      "rejected",
      "cancelled",
      "completed",
    ],
  })
    .notNull()
    .default("submitted"),
  adminNotes: text("admin_notes"),
  // Who acted
  reviewedById: text("reviewed_by_id").references(() => users.id),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  cancelledById: text("cancelled_by_id").references(() => users.id),
  cancelledAt: integer("cancelled_at", { mode: "timestamp" }),
  cancellationReason: text("cancellation_reason"),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  ...timestamps,
});

// Individual day/time slots of a booking. A booking covers one or more slots
// (e.g. training on Mon/Wed/Fri, each with its own start/end).
export const bookingSlots = sqliteTable("booking_slots", {
  id: text("id").primaryKey(),
  bookingId: text("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  startAt: integer("start_at", { mode: "timestamp" }).notNull(),
  endAt: integer("end_at", { mode: "timestamp" }).notNull(),
  ...timestamps,
});

// Full audit trail of status transitions + notes.
export const bookingEvents = sqliteTable("booking_events", {
  id: text("id").primaryKey(),
  bookingId: text("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  note: text("note"),
  actorId: text("actor_id").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Per-user inbox: in-app notification center + email dispatch hook.
export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["booking_created", "status_changed"] }).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  bookingId: text("booking_id").references(() => bookings.id, {
    onDelete: "cascade",
  }),
  readAt: integer("read_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type Facility = typeof facilities.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type BookingSlot = typeof bookingSlots.$inferSelect;
export type BookingEvent = typeof bookingEvents.$inferSelect;
export type AvailabilityOverride = typeof availabilityOverrides.$inferSelect;
export type Closure = typeof closures.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
