import "dotenv/config";
import { db } from "../db";
import * as schema from "../db/schema";
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { THA_VENUES } from "../data/venues";

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@tha-venues.test";
  const adminPass = process.env.ADMIN_PASSWORD ?? "admin123";

  const passwordHash = await hash(adminPass, 10);

  await db
    .insert(schema.users)
    .values({
      id: crypto.randomUUID(),
      email: adminEmail,
      name: "THA Venues Administrator",
      passwordHash,
      role: "admin",
      station: "Scarborough",
    })
    .onConflictDoNothing();

  const existing = await db.select().from(schema.facilities);
  const bySlug = new Map(existing.map((f) => [f.slug, f]));

  let inserted = 0;
  let updated = 0;

  for (const v of THA_VENUES) {
    const researchFields = {
      name: v.name,
      type: v.type,
      description: v.description,
      address: v.address,
      community: v.community,
      indoorOutdoor: v.indoorOutdoor,
      bookingStatus: v.bookingStatus,
      bookingAuthority: v.bookingAuthority,
      bookingPhone: v.bookingPhone ?? null,
      bookingEmail: v.bookingEmail ?? null,
      sources: v.sources.length > 0 ? v.sources : null,
      researchNotes: v.notes ?? null,
    };

    const current = bySlug.get(v.slug);

    if (current) {
      // Preserve pilot data (rates, hours, deposits) on already-seeded rows;
      // enrich them with the researched fields.
      const amenities = Array.from(
        new Set([
          ...(current.amenities ?? []),
          ...(v.amenities ?? []),
        ])
      );
      await db
        .update(schema.facilities)
        .set({
          ...researchFields,
          capacity: v.capacity ?? current.capacity,
          amenities: amenities.length > 0 ? amenities : null,
        })
        .where(eq(schema.facilities.slug, v.slug));
      updated++;
    } else {
      await db.insert(schema.facilities).values({
        id: crypto.randomUUID(),
        slug: v.slug,
        capacity: v.capacity ?? null,
        amenities: v.amenities.length > 0 ? v.amenities : null,
        ...researchFields,
      });
      inserted++;
    }
  }

  // Facilities seeded before the research that the dataset doesn't cover stay untouched.
  const covered = new Set(THA_VENUES.map((v) => v.slug));
  const legacyKept = existing.filter((f) => !covered.has(f.slug)).length;

  console.log("Seeded:");
  console.log(`  admin: ${adminEmail} / ${adminPass}`);
  console.log(`  facilities: ${existing.length + inserted} total`);
  console.log(`  inserted: ${inserted}, updated: ${updated}, legacy kept: ${legacyKept}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
