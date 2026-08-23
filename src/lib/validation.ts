import { z } from "zod";

// Validate the booking slots (facility rules are applied in the service layer).
export const bookingSlotSchema = z.object({
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
});

export const bookingSchema = z.object({
  facilityId: z.string().uuid().or(z.string().min(1)),
  eventType: z.enum([
    "wedding",
    "funeral",
    "training",
    "meeting",
    "sports",
    "community",
    "other",
  ]),
  eventTitle: z.string().trim().min(2).max(120),
  expectedAttendees: z.number().int().positive().optional(),
  slots: z.array(bookingSlotSchema).min(1),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const statusUpdateSchema = z.object({
  status: z.enum(["under_review", "approved", "rejected", "cancelled"]),
  note: z.string().trim().max(500).optional(),
});

export const availabilityActionSchema = z.object({
  facilityId: z.string().min(1),
  action: z.enum(["available", "unavailable"]),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  reason: z.string().trim().max(300).optional(),
});

// Whole-day facility closures, submitted as yyyy-mm-dd dates (inclusive range).
export const closureSchema = z.object({
  facilityId: z.string().min(1),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "fromDate must be yyyy-mm-dd"),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "toDate must be yyyy-mm-dd"),
  reason: z.string().trim().min(2, "Give a short reason").max(300),
});
