import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookingSlots, bookings, facilities, users } from "@/db/schema";

const TABLES = [
  "notifications",
  "booking_slots",
  "booking_events",
  "bookings",
  "availability_overrides",
  "closures",
  "users",
  "facilities",
];

/** Empty all tables between tests (FK checks off so order does not matter). */
export function resetDb(): void {
  const client = db.$client;
  client.exec("PRAGMA foreign_keys = OFF;");
  for (const t of TABLES) client.exec(`DELETE FROM ${t};`);
  client.exec("PRAGMA foreign_keys = ON;");
}

let seq = 0;

export function seedFacility(
  overrides: Partial<typeof facilities.$inferInsert> = {}
) {
  seq += 1;
  const row: typeof facilities.$inferInsert = {
    id: crypto.randomUUID(),
    name: `Test Hall ${seq}`,
    slug: `test-hall-${seq}`,
    type: "hall",
    address: "Test Address",
    community: "Scarborough",
    active: true,
    openingHours: Array.from({ length: 7 }, (_, dow) => ({
      dow,
      open: "08:00",
      close: "18:00",
    })),
    ...overrides,
  };
  db.insert(facilities).values(row).run();
  return db.select().from(facilities).where(eq(facilities.id, row.id!)).get()!;
}

export function seedUser(
  overrides: Partial<typeof users.$inferInsert> = {}
) {
  seq += 1;
  const row: typeof users.$inferInsert = {
    id: crypto.randomUUID(),
    email: `user-${seq}-${crypto.randomUUID().slice(0, 8)}@test.dev`,
    name: "Test User",
    passwordHash: "unused-in-tests",
    role: "user",
    identityProvider: "local",
    ...overrides,
  };
  db.insert(users).values(row).run();
  return db.select().from(users).where(eq(users.id, row.id!)).get()!;
}

export function seedBooking(input: {
  facilityId: string;
  userId: string;
  startAt: Date;
  endAt: Date;
  status?: typeof bookings.$inferSelect.status;
}) {
  seq += 1;
  const bookingId = crypto.randomUUID();
  db.insert(bookings)
    .values({
      id: bookingId,
      reference: `THA-TEST-${String(seq).padStart(6, "0")}`,
      facilityId: input.facilityId,
      userId: input.userId,
      eventType: "community",
      eventTitle: "Test event",
      startAt: input.startAt,
      endAt: input.endAt,
      status: input.status ?? "approved",
      feeAmount: 0,
    })
    .run();
  db.insert(bookingSlots)
    .values({
      id: crypto.randomUUID(),
      bookingId,
      startAt: input.startAt,
      endAt: input.endAt,
    })
    .run();
}

/** Local-time date helper: `offset` days from today at `hour`:00. */
export function at(offset: number, hour: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(hour, 0, 0, 0);
  return d;
}
