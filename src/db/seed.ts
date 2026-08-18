import "dotenv/config";
import { db } from "../db";
import * as schema from "../db/schema";
import { hash } from "bcryptjs";

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@tha-venues.test";
  const adminPass = process.env.ADMIN_PASSWORD ?? "admin123";

  const passwordHash = await hash(adminPass, 10);

  await db.insert(schema.users).values({
    id: crypto.randomUUID(),
    email: adminEmail,
    name: "THA Venues Administrator",
    passwordHash,
    role: "admin",
    station: "Scarborough",
  });

  const facilities: (typeof schema.facilities.$inferInsert)[] = [
    {
      id: crypto.randomUUID(),
      name: "Glamorgan Multipurpose Facility",
      slug: "glamorgan-multipurpose-facility",
      type: "multipurpose",
      description:
        "Refurbished community hub (2025) with kitchen, A/C, improved accessibility and upgraded electricals. Popular for weddings, funerals, meetings and community events.",
      address: "Glamorgan, Belle Garden",
      community: "Glamorgan",
      capacity: 200,
      halfDayRate: 350,
      fullDayRate: 650,
      depositAmount: 100,
      bookingNoticeDays: 3,
      maxAdvanceDays: 90,
      amenities: ["Air conditioning", "Kitchen", "Burglar proofing", "Accessible entrance"],
      openingHours: [
        { dow: 0, open: "08:00", close: "22:00" },
        { dow: 1, open: "08:00", close: "22:00" },
        { dow: 2, open: "08:00", close: "22:00" },
        { dow: 3, open: "08:00", close: "22:00" },
        { dow: 4, open: "08:00", close: "22:00" },
        { dow: 5, open: "08:00", close: "22:00" },
        { dow: 6, open: "08:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Calder Hall Multipurpose Facility",
      slug: "calder-hall-multipurpose-facility",
      type: "multipurpose",
      description:
        "Well-used community multipurpose facility in Calder Hall. Suitable for meetings, social events and community programmes.",
      address: "Calder Hall",
      community: "Calder Hall",
      capacity: 150,
      halfDayRate: 300,
      fullDayRate: 550,
      depositAmount: 100,
      amenities: ["Kitchen", "Meeting space"],
      openingHours: [
        { dow: 0, open: "08:00", close: "22:00" },
        { dow: 1, open: "08:00", close: "22:00" },
        { dow: 2, open: "08:00", close: "22:00" },
        { dow: 3, open: "08:00", close: "22:00" },
        { dow: 4, open: "08:00", close: "22:00" },
        { dow: 5, open: "08:00", close: "22:00" },
        { dow: 6, open: "08:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Lambeau Multipurpose Facility",
      slug: "lambeau-multipurpose-facility",
      type: "multipurpose",
      description:
        "Community multipurpose facility in Lambeau serving the surrounding villages.",
      address: "Lambeau",
      community: "Lambeau",
      capacity: 150,
      halfDayRate: 300,
      fullDayRate: 550,
      depositAmount: 100,
      amenities: ["Kitchen"],
      openingHours: [
        { dow: 0, open: "08:00", close: "22:00" },
        { dow: 1, open: "08:00", close: "22:00" },
        { dow: 2, open: "08:00", close: "22:00" },
        { dow: 3, open: "08:00", close: "22:00" },
        { dow: 4, open: "08:00", close: "22:00" },
        { dow: 5, open: "08:00", close: "22:00" },
        { dow: 6, open: "08:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Buccoo Multipurpose Facility",
      slug: "buccoo-multipurpose-facility",
      type: "multipurpose",
      description:
        "Community multipurpose facility in Buccoo, a hub for the Buccoo village and surrounding areas.",
      address: "Buccoo",
      community: "Buccoo",
      capacity: 150,
      halfDayRate: 300,
      fullDayRate: 550,
      depositAmount: 100,
      amenities: ["Kitchen"],
      openingHours: [
        { dow: 0, open: "08:00", close: "22:00" },
        { dow: 1, open: "08:00", close: "22:00" },
        { dow: 2, open: "08:00", close: "22:00" },
        { dow: 3, open: "08:00", close: "22:00" },
        { dow: 4, open: "08:00", close: "22:00" },
        { dow: 5, open: "08:00", close: "22:00" },
        { dow: 6, open: "08:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Shaw Park Recreational Ground",
      slug: "shaw-park-recreational-ground",
      type: "recreation_ground",
      description:
        "Major recreational ground undergoing upgrades (2026). Suitable for football, track & field and community events.",
      address: "Shaw Park, Scarborough",
      community: "Scarborough",
      capacity: 1000,
      fullDayRate: 800,
      depositAmount: 200,
      amenities: ["Paved perimeter", "Floodlights"],
      openingHours: [
        { dow: 0, open: "06:00", close: "22:00" },
        { dow: 1, open: "06:00", close: "22:00" },
        { dow: 2, open: "06:00", close: "22:00" },
        { dow: 3, open: "06:00", close: "22:00" },
        { dow: 4, open: "06:00", close: "22:00" },
        { dow: 5, open: "06:00", close: "22:00" },
        { dow: 6, open: "06:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Roxborough Sporting Complex",
      slug: "roxborough-sporting-complex",
      type: "sporting_complex",
      description:
        "Sporting complex serving the windward side of Tobago. Hosts football, athletics and community events.",
      address: "Roxborough",
      community: "Roxborough",
      capacity: 800,
      fullDayRate: 700,
      depositAmount: 200,
      amenities: ["Pavilion", "Floodlights"],
      openingHours: [
        { dow: 0, open: "06:00", close: "22:00" },
        { dow: 1, open: "06:00", close: "22:00" },
        { dow: 2, open: "06:00", close: "22:00" },
        { dow: 3, open: "06:00", close: "22:00" },
        { dow: 4, open: "06:00", close: "22:00" },
        { dow: 5, open: "06:00", close: "22:00" },
        { dow: 6, open: "06:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Mount Pleasant Sporting Facility",
      slug: "mount-pleasant-sporting-facility",
      type: "recreation_ground",
      description:
        "Sporting facility recently upgraded to national standard (2026). Aiming to host Tier 2 football matches.",
      address: "Mount Pleasant",
      community: "Mount Pleasant",
      capacity: 500,
      fullDayRate: 600,
      depositAmount: 150,
      amenities: ["Football pitch"],
      openingHours: [
        { dow: 0, open: "06:00", close: "22:00" },
        { dow: 1, open: "06:00", close: "22:00" },
        { dow: 2, open: "06:00", close: "22:00" },
        { dow: 3, open: "06:00", close: "22:00" },
        { dow: 4, open: "06:00", close: "22:00" },
        { dow: 5, open: "06:00", close: "22:00" },
        { dow: 6, open: "06:00", close: "22:00" },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Scarborough Esplanade",
      slug: "scarborough-esplanade",
      type: "recreation_ground",
      description:
        "Seafront public esplanade in the capital. Used for walks, community events and gatherings.",
      address: "Scarborough",
      community: "Scarborough",
      capacity: 2000,
      fullDayRate: 500,
      depositAmount: 150,
      amenities: ["Seafront", "Open space"],
      openingHours: [
        { dow: 0, open: "06:00", close: "22:00" },
        { dow: 1, open: "06:00", close: "22:00" },
        { dow: 2, open: "06:00", close: "22:00" },
        { dow: 3, open: "06:00", close: "22:00" },
        { dow: 4, open: "06:00", close: "22:00" },
        { dow: 5, open: "06:00", close: "22:00" },
        { dow: 6, open: "06:00", close: "22:00" },
      ],
    },
  ];

  await db.insert(schema.facilities).values(facilities);

  console.log("Seeded:");
  console.log(`  admin: ${adminEmail} / ${adminPass}`);
  console.log(`  facilities: ${facilities.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
