# `LLD.md` — Low-Level Design

## 1. Directory Structure
```text
src/
├── app/
│   ├── layout.tsx                      # Fonts (Space Grotesk + Plus Jakarta Sans), warm canvas bg
│   ├── globals.css                     # Neo-Brutalist utility classes & theme variables
│   ├── page.tsx                        # Host event creation page
│   ├── e/[slug]/
│   │   ├── page.tsx                    # Shared event workspace page
│   │   └── host/route.ts               # GET: validates host token, sets cookie, 302 redirects
│   └── api/events/
│       ├── route.ts                    # POST: create event
│       └── [slug]/
│           ├── route.ts                # GET: fetch event + participants + computed spans
│           └── availability/
│               ├── route.ts            # POST: submit new range
│               └── [id]/
│                   ├── route.ts        # PATCH / DELETE: edit or remove range
│                   └── unlock/route.ts # POST: verify 4-digit PIN & issue edit cookie
├── components/
│   ├── ui/                             # Neo-Brutalist primitives (Button, Card, Input, Badge, Drawer, Calendar)
│   ├── create-event-form.tsx
│   ├── event-workspace.tsx             # Top-level client state & optimistic/refetch orchestration
│   ├── host-banner.tsx                 # Copy invite + Copy private host link banner
│   ├── availability-form.tsx           # Name + react-day-picker range + optional 4-digit PIN
│   ├── top-dates-grid.tsx              # Ranked Top 3 span cards
│   ├── span-detail-drawer.tsx          # Bottom drawer / modal: Who's In vs Who's Missing
│   ├── all-dates-and-roster.tsx        # Collapsible full spans + participant roster + host delete
│   ├── pin-unlock-modal.tsx            # 4-digit PIN input modal for cross-device edit
│   └── whatsapp-copy-button.tsx        # One-tap formatted copy with fallback
├── db/
│   ├── index.ts                        # Neon + Drizzle client initialization
│   └── schema.ts                       # Drizzle PostgreSQL schema
└── lib/
    ├── dates.ts                        # Pure YYYY-MM-DD utilities (NO UTC Date drift)
    ├── overlap.ts                      # Deterministic exact-set grouping & ranking engine
    ├── crypto.ts                       # randomToken, sha256, scrypt hash/verify, timingSafeEqual
    ├── cookies.ts                      # Read/write HttpOnly event-scoped cookies
    ├── rate-limit.ts                   # IP rate-limit helper
    ├── whatsapp.ts                     # WhatsApp markdown message builder
    └── validation.ts                   # Shared Zod schemas
```

## 2. Database Schema (`src/db/schema.ts`)

```typescript
import {
  pgTable,
  uuid,
  varchar,
  text,
  date,
  integer,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 16 }).notNull().unique(),
  title: varchar("title", { length: 80 }).notNull(),
  description: varchar("description", { length: 200 }),
  adminTokenHash: varchar("admin_token_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const availabilities = pgTable(
  "availabilities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 40 }).notNull(),
    // Drizzle mode: 'string' guarantees pure "YYYY-MM-DD" strings, never JS Date objects
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    editTokenHash: varchar("edit_token_hash", { length: 64 }).notNull(),
    pinHash: text("pin_hash"), // format: "saltHex:derivedKeyHex" or null
    pinFailedAttempts: integer("pin_failed_attempts").default(0).notNull(),
    pinLockedUntil: timestamp("pin_locked_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("availabilities_event_id_idx").on(table.eventId),
    uniqueIndex("availabilities_event_lower_name_uidx").on(
      table.eventId,
      sql`lower(trim(${table.name}))`
    ),
  ]
);
```

## 3. Cookie & Cryptography Specification

### Cookie Naming & Flags
Use per-event cookie names derived from the slug so multiple events never collide:
* Host cookie: `cd_host_${slug}` → value: `<rawAdminToken>`
* Edit cookie: `cd_edit_${slug}` → value: `${participantId}.${rawEditToken}`
* Attributes on both:
  * `httpOnly: true`
  * `sameSite: "lax"`
  * `secure: process.env.NODE_ENV === "production"`
  * `path: "/"`
  * `maxAge: 60 * 60 * 24 * 90` (90 days)

### Cryptography (`src/lib/crypto.ts`)
* **High-entropy tokens (`adminToken`, `editToken`):** `crypto.randomBytes(32).toString("hex")`. Hash with `SHA-256` hex. Compare using `crypto.timingSafeEqual`.
* **4-Digit PINs:** `crypto.scryptSync(pin, salt, 64)` with `salt = crypto.randomBytes(16).toString("hex")`, stored as `${salt}:${derivedHex}`. Always verify with `crypto.timingSafeEqual`.

## 4. API Contracts & Validation (`src/lib/validation.ts`)

### Shared Validation Rules
* `dateStringSchema`: `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)` + valid calendar date check.
* `pinSchema`: `z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits")`.
* Range refinement: `endDate >= startDate`, day span `<= 90`, `startDate >= todayMinusOneDay`, `endDate <= todayPlus365Days`.

### Endpoint Contracts

| Endpoint | Request Body | Success Response | Error Codes |
| :--- | :--- | :--- | :--- |
| `POST /api/events` | `{ title: string, description?: string }` | `201`: `{ slug, title, description, hostClaimPath }` | `400` validation, `429` rate limit |
| `GET /api/events/[slug]` | — | `200`: `{ event: { slug, title, description, createdAt }, viewer: { isHost: boolean, myParticipantId: string \| null }, participants: [{ id, name, startDate, endDate, hasPin }], spans: OverlapSpan[], totalParticipants: number }` | `404` not found |
| `POST /api/events/[slug]/availability` | `{ name: string, startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD", pin?: "1234" }` | `201`: `{ participant: { id, name, startDate, endDate, hasPin } }` (+ sets `cd_edit_${slug}`) | `400` invalid range, `404` event missing, `409` duplicate name (include `{ existingParticipantId, hasPin }` so UI can immediately offer PIN unlock!), `422` event cap (50) reached, `429` rate limit |
| `PATCH /api/events/[slug]/availability/[id]` | `{ name?: string, startDate?: string, endDate?: string, pin?: string \| null }` | `200`: `{ participant }` | `401`/`403` invalid cookie, `404` missing, `409` duplicate name |
| `DELETE /api/events/[slug]/availability/[id]` | — | `200`: `{ deletedId }` (+ clears `cd_edit_${slug}` if self-delete) | `401`/`403` neither owner nor host, `404` missing |
| `POST /api/events/[slug]/availability/[id]/unlock` | `{ pin: "1234" }` | `200`: `{ unlocked: true, participant }` (+ rotates `editTokenHash` & sets fresh `cd_edit_${slug}`) | `400` no PIN configured on row, `401` wrong PIN (`{ remainingAttempts }`), `429` locked (`{ lockedUntil }`) |

## 5. Date-Handling Rules (`src/lib/dates.ts`)
Never pass `YYYY-MM-DD` strings through `new Date(str)` followed by `.toISOString()` or local `.getDate()`. Build pure calendar helpers using UTC-pinned integer arithmetic:

```typescript
// Parse "YYYY-MM-DD" to an integer day number (days since epoch) using Date.UTC
export function parseDateToDayIndex(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function dayIndexToDateString(dayIndex: number): string {
  const dt = new Date(dayIndex * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isWeekend(dateStr: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6; // Sunday or Saturday
}

// Convert react-day-picker local Date object -> pure "YYYY-MM-DD" using LOCAL year/month/day
export function localDateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
```

## 6. Exact Overlap & Consecutive Grouping Algorithm (`src/lib/overlap.ts`)

### Output Type
```typescript
export interface OverlapSpan {
  startDate: string;          // "YYYY-MM-DD"
  endDate: string;            // "YYYY-MM-DD"
  dayCount: number;           // inclusive count of days in span
  availableIds: string[];     // sorted participant IDs
  missingIds: string[];       // sorted participant IDs not in availableIds
  availableCount: number;
  totalCount: number;
  includesWeekend: boolean;
}
```

### Deterministic Steps
1. If `participants.length === 0`, return `[]`.
2. Build `dayMap = new Map<number, string[]>()` (keyed by `dayIndex`):
   * For each participant `p`, loop `day = parseDateToDayIndex(p.startDate)` through `parseDateToDayIndex(p.endDate)` inclusive and push `p.id`.
3. Extract all keys of `dayMap`, sort numerically ascending.
4. For each `dayIndex`, sort its `availableIds` alphabetically and build a signature string `key = availableIds.join(",")`.
5. **Merge consecutive days with identical participant sets:**
   * Iterate sorted day indices.
   * If `currentDay === prevSpan.endDay + 1` AND `currentKey === prevSpan.key`: extend `prevSpan.endDay = currentDay`.
   * Otherwise, start a new span.
6. Compute metadata for each span: `startDate`, `endDate`, `dayCount`, `missingIds`, `includesWeekend` (true if any day in the span is Saturday or Sunday).
7. **Sort spans (Tie-Breaking Priority):**
   1. `b.availableCount - a.availableCount` (Most players first)
   2. `Number(b.includesWeekend) - Number(a.includesWeekend)` (Spans covering Sat/Sun win ties)
   3. `b.dayCount - a.dayCount` (Longer continuous availability window wins next)
   4. `a.startDate.localeCompare(b.startDate)` (Earliest date breaks final ties)

## 7. WhatsApp Share Message Formatter (`src/lib/whatsapp.ts`)
Format Top 3 spans cleanly for WhatsApp mobile chat:

```text
*Winter Break Match — Best Dates*

1. *Dec 27 – Dec 29* — 8/10 players (Missing: Amit, Riya)
2. *Sun, Dec 28* — 7/10 players (Missing: Amit, Riya, Dev)
3. *Fri, Dec 26* — 6/10 players

Add or update your dates here:
https://your-domain.com/e/k9x2m7pq4z
```
*Rule:* If `missingNames.length === 0`, print `(Everyone's in!)`. If `missingNames.length` is greater than 3, truncate to first 2 names + `+N more` so the message stays compact.
