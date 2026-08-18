import { z } from "zod";

// Validate the booking slot (facility rules are applied in the service layer).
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
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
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
