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
| `npm run test`    | Domain test suite (`vitest run`)             |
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
    admin/       staff moderation queue with filters + search, venue
                 availability editor (block/reopen slots, whole-day closures)
    login, register
```

## Design decisions

- **Slots**: availability is computed from each facility's opening hours in
  60-minute slots; the facility page renders a widget month calendar (green =
  has a free slot, red = fully booked). Picking an available day reveals a
  "Start booking" button below the calendar, which opens the booking form
  inline pre-filled with that day. Any overlap with an active booking, a
  closure, or an admin-set `availability_overrides` window marks a slot taken.
  Booking creation re-checks conflicts server-side inside a transaction.
- **Multi-day bookings**: a booking holds one or more `booking_slots` rows
  (e.g. training Mon/Wed/Fri, each with its own start/end). The booking form
  lets you add a row per day; the fee is the sum across slots, and every slot
  is conflict-checked and reflected on the calendars. The header
  `bookings.start_at/end_at` caches the earliest start / latest end for lists
  and the admin queue, which show a "N days" badge for multi-day requests.
- **Admin availability**: staff can block or reopen slots per venue
  (`/admin/availability`). "Unavailable" inserts an override window; "available"
  removes/contracts overlapping windows (interval subtraction) so a slot with a
  real booking can never be silently re-opened. Whole-day closures (e.g.
  maintenance) are managed separately and override all slots in their range.
- **Tests**: `npm run test` runs the domain suite (Vitest + a scratch SQLite
  database migrated from `drizzle/`): fee computation, the status-transition
  matrix, availability/conflict rules (incl. the half-open interval
  regression), and override interval subtraction.
- **References**: sequential `THA-BK-000001` style, human-readable for the
  citizen-facing workflow.
- **Notifications**: every booking event writes an in-app notification
  (`/notifications`, bell in the header with unread count) — applicants are
  confirmed on submit and updated on every status change; staff are alerted on
  each new submission. Emails ride the same events via a pluggable channel:
  with `RESEND_API_KEY` set they're sent for real, otherwise logged to the dev
  console (see `.env.example`).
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

- Email delivery needs a real provider (Resend) or SMTP transport — without a
  key, emails log to the dev console.
- Deposits are recorded but not collected online.
- Availability is displayed in 60-minute increments.
