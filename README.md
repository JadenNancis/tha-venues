# THA Venues

Community & sporting facility booking for the **Tobago House of Assembly (THA)**.
Residents of Tobago can browse THA-managed halls, grounds, courts and complexes,
check live availability, and submit booking requests online. THA staff review
requests through a moderation queue — no paper forms, no queueing at the office.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS v4**, **Drizzle ORM**
over **SQLite** (better-sqlite3), **JWT session cookies** (jose), and **Zod**
validation. This is a pilot; the identity layer is designed to integrate with
**TobagoID** (TITL) when its OIDC specifications are available.

## Status of the booking lifecycle

```
user submits ──> under review ──> approved ──> completed
                    │                 │
                    └─> rejected      └─> cancelled (by user or staff)
```

Every transition is role-checked (a user can only cancel their own booking;
staff/admin approve, reject, complete or cancel), writes an audit event to
`booking_events`, and is validated for slot conflicts on the server.

## Getting started

```bash
npm install

# Database
cp .env.example .env.local   # then set a real SESSION_SECRET
npx drizzle-kit generate      # create migrations from src/db/schema.ts
npx drizzle-kit migrate       # apply migrations
npm run db:seed               # admin user + 100+ THA facilities (idempotent)

npm run dev                   # http://localhost:3000
```

Seed sign-in: `admin@tha-venues.test` / `admin123` (change `ADMIN_EMAIL` /
`ADMIN_PASSWORD` in `.env.local` before seeding in any shared environment).

## Venue data

The facility catalogue is seeded from the research dataset in
`src/data/venues.ts` — 100 THA venues (THA-001..THA-100) ingested from THA
community and sport research. Each record carries a booking status (confirmed
booking route, public use / booking likely, unverified, permission required,
historical, or component of a larger facility), the THA booking authority and
contact, amenities, and source links. Only `confirmed` and `likely` venues are
bookable online; the rest direct visitors to the booking authority.
`npm run db:seed` is idempotent — re-running it upserts the dataset without
duplicating records.

## Scripts

| Script            | Purpose                                   |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Development server                        |
| `npm run build`   | Production build                          |
| `npm run start`   | Serve the production build                |
| `npm run db:seed` | Seed admin user + facilities (`tsx`)      |
| `npm run lint`    | ESLint                                    |

## Project layout

```
src/
  db/            schema.ts, drizzle client, seed script
  lib/           auth (JWT sessions), bookings domain, availability, validation
  app/
    api/         auth (register/login/logout/me), facilities, availability,
                 bookings (create/list/transition), admin queue
    facilities/  catalogue, facility detail + availability grid, booking form
    bookings/    "My bookings" list, booking detail + audit timeline
    admin/       staff moderation queue with filters + search
    login, register
```

## Design decisions

- **Slots**: availability is computed from each facility's opening hours in
  60-minute slots over the next 7 days; any overlap with an active booking or
  a closure marks a slot taken. Booking creation re-checks conflicts server-side
  inside a transaction.
- **References**: sequential `THA-BK-000001` style, human-readable for the
  citizen-facing workflow.
- **Identity**: `users.identity_provider` (local | tobagoid | oidc) and
  `identity_subject` store the external identity. `verifyIdentityProviderToken`
  in `src/lib/auth.ts` is the seam for the TobagoID OIDC exchange; local
  password auth is the fallback until then.

## TobagoID integration roadmap

1. **Discovery** — obtain TobagoID (TITL) OIDC discovery document
   (authorization, token, JWKS endpoints; supported scopes incl. `openid`,
   `email`, `profile`).
2. **OIDC client registration** — register `tha-venues` as a confidential
   client; keep `client_secret` server-side only.
3. **Implement the flow** — replace the `verifyIdentityProviderToken` stub with
   the authorization-code + PKCE exchange; link the returned `sub` to
   `users.identity_subject` (upsert user on first sign-in).
4. **Session upgrade** — keep the existing JWT session cookie; only the
   sign-in mechanism changes, so the rest of the app is untouched.
5. **Production hardening** — move to a managed Postgres instance, add email
   notification on booking transitions, and add the deposit payment record.

## Known limitations (pilot scope)

- Email notifications are not yet sent (no SMTP provider wired up).
- Deposits are recorded but not collected online.
- Availability is displayed in 60-minute increments.
