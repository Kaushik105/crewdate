<p align="center">
  <img src="./src/app/icon.svg" alt="CrewDate icon" width="72" height="72" />
</p>

<h1 align="center">CrewDate</h1>

<p align="center">
  <strong>Find when everyone's available — zero login, built for friend groups.</strong>
</p>

CrewDate replaces messy WhatsApp polls with one shareable link. Friends mark any mix of individual days and date ranges when they're available, and CrewDate instantly ranks the best overlapping dates, shows who's in vs. who's missing, and formats a one-tap summary ready to paste into WhatsApp.

Built end-to-end on the **Bun** runtime with **Next.js 15 (App Router)**, **Drizzle ORM**, and **Neon Serverless PostgreSQL**.

---

## Features

- **Zero-friction entry:** No accounts, passwords, OAuth, or email/phone prompts. Opening a shared link to submitting availability takes seconds.
- **Hybrid multi-range + discrete date picker:**
  - **Add Range mode:** Tap a start date, then an end date (repeat to add multiple ranges; tapping once adds a single day).
  - **Pick Days mode:** Toggle individual dates on or off (supports desktop `Shift + Click` range fill).
  - Removable compressed date chips (`Dec 21–23 ×`, `Dec 26 ×`, `Dec 29–31 ×`), live day count, and **Clear all**.
- **Deterministic overlap ranking:** Consecutive calendar days with the **exact same set** of available people merge into one span (including across month/year rollovers like `Dec 31 → Jan 1`), while adjacent days with the same count but *different* people stay separate. Ties break by:
  1. Most people available
  2. Includes a weekend (Sat/Sun)
  3. Longer continuous span
  4. Earliest start date
- **Top 3 cards + detail view:** Tap any ranked card to open **Who's In** and **Who's Missing** in a bottom sheet drawer on mobile (`< 768px`) or a centered modal on desktop (`>= 768px`).
- **One-tap WhatsApp copy:** Copies a formatted `*bold*` summary (and host invite link) with a hidden-`textarea` `execCommand('copy')` fallback for older WhatsApp in-app browsers.
- **Zero-login ownership & moderation:**
  - **Silent `HttpOnly` edit cookie:** Returning on the same browser shows a collapsed *"You're in as [Name] · [Edit]"* bar automatically.
  - **Optional 4-digit PIN:** Hashed with `scrypt` + per-entry 16-byte random salt so friends can unlock and edit from another device. Unlocking rotates the edit cookie and locks out for 15 minutes (`429`) after 5 wrong attempts.
  - **Host claim link:** Visiting `/e/[slug]/host?token=...` validates the token, sets an `HttpOnly` host cookie, and immediately `302`-redirects to `/e/[slug]` so the secret never stays in the URL bar or history.
- **Zero timezone drift:** All dates are stored as pure `YYYY-MM-DD` strings in PostgreSQL `text[]` and processed with UTC-pinned integer day arithmetic — never passed through `.toISOString()`.
- **Tactile Neo-Brutalist UI:** High-contrast `#111111` framing, hard zero-blur offset shadows, `:active` press physics, self-hosted variable fonts (`Space Grotesk` + `Plus Jakarta Sans`), and reduced-motion support.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Package Manager** | [Bun](https://bun.sh) (`>= 1.4`) |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript 5.9 (`strict: true`) |
| **Styling & UI** | Tailwind CSS v4, Radix UI (`Dialog`, `Slot`), `vaul` (mobile drawer), `lucide-react` |
| **Calendar** | `react-day-picker` v9 with custom hybrid range/single-day controller |
| **Fonts** | Self-hosted `@fontsource-variable/space-grotesk` & `@fontsource-variable/plus-jakarta-sans` |
| **Database & ORM** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM |
| **Validation & IDs** | Zod v4, `nanoid` |
| **Testing** | `bun:test` |

---

## Quick Start

### Prerequisites
- [Bun](https://bun.sh) installed (`bun -v`)
- A [Neon PostgreSQL](https://neon.tech) database URL

### 1. Install dependencies
```bash
bun install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and paste your Neon connection string:
```bash
cp .env.example .env.local
```

```env
DATABASE_URL="postgresql://user:password@ep-example.region.aws.neon.tech/crewdate?sslmode=require"
```

### 3. Push the database schema
`drizzle.config.ts` loads `.env.local` automatically:
```bash
bun run db:push
```

### 4. Start the development server
```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
| :--- | :--- |
| `bun run dev` | Start Next.js dev server with Turbopack on Bun |
| `bun run build` | Create production build on Bun |
| `bun run start` | Start production server on Bun |
| `bun run lint` | Run ESLint (`next/core-web-vitals` + TypeScript rules) |
| `bun run typecheck` | Run `tsc --noEmit` |
| `bun test` | Run all unit tests with `bun:test` |
| `bun run test:watch` | Run unit tests in watch mode |
| `bun run db:push` | Push Drizzle schema to Neon PostgreSQL |
| `bun run db:generate` | Generate SQL migrations in `drizzle/` |
| `bun run db:studio` | Open Drizzle Studio |

---

## Route & API Map

| Route | Method | Responsibility |
| :--- | :--- | :--- |
| `/` | Page | Host event creation form |
| `/e/[slug]` | Page | Shared event workspace (availability form, Top 3 cards, drawer/modal, full roster, WhatsApp copy) |
| `/e/[slug]/host?token=...` | `GET` | Validates host token, sets `HttpOnly` host cookie, and `302`-redirects to `/e/[slug]` |
| `/api/events` | `POST` | Creates an event, sets host cookie, returns `{ slug, title, description, hostClaimPath }` |
| `/api/events/[slug]` | `GET` | Returns sanitized event metadata, viewer session flags, participants (`dates: string[]`), and computed overlap spans |
| `/api/events/[slug]/availability` | `POST` | Submits normalized `dates: string[]` (optional 4-digit PIN), enforces 50-person cap (`422`) and case-insensitive unique names (`409`), sets edit cookie |
| `/api/events/[slug]/availability/[id]` | `PATCH`, `DELETE` | Updates (owner only) or deletes (owner or host) an entry; returns `403` otherwise |
| `/api/events/[slug]/availability/[id]/unlock` | `POST` | Verifies 4-digit PIN via `scrypt`, rotates edit cookie, resets attempts, or locks out for 15 minutes (`429`) after 5 wrong guesses |

---

## Security Notes

- **Never leaks secrets:** `adminTokenHash`, `editTokenHash`, and `pinHash` are never returned in API responses or RSC props.
- **Server-enforced authorization:** All `PATCH`, `DELETE`, and `unlock` routes verify the `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookie or `scrypt` PIN server-side using constant-time comparisons (`crypto.timingSafeEqual`).
- **One-time host claim storage:** On creation, `hostClaimPath` is kept briefly in `sessionStorage` for the creating browser's dismissible banner so it never needs to be exposed again via `GET` or SSR.
- **Abuse caps:** Max 50 participants per event, max 90 selected dates per participant, date window bounded to yesterday through +365 days, and per-IP sliding-window rate limiting on write/unlock endpoints.

---

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx                        # Self-hosted fonts & Toast provider
│   ├── globals.css                       # Neo-Brutalist tokens, calendar & modal styles
│   ├── page.tsx                          # Host event creation page
│   ├── e/[slug]/
│   │   ├── page.tsx                      # Shared event workspace (RSC)
│   │   ├── loading.tsx                   # Skeleton loading state
│   │   ├── not-found.tsx                 # Event not found state
│   │   └── host/route.ts                 # 302 host claim route handler
│   └── api/events/                       # REST API route handlers
├── components/
│   ├── ui/                               # Neo-Brutalist primitives (Button, Card, Input, Badge, Drawer, Modal, Toast)
│   ├── availability-form.tsx             # Hybrid Add Range / Pick Days calendar + removable chips
│   ├── event-workspace.tsx               # Client state & refetch orchestration
│   ├── host-banner.tsx                   # Copy invite + private host link banner
│   ├── top-dates-grid.tsx                # Ranked Top 3 overlap cards
│   ├── span-detail-drawer.tsx            # Mobile bottom drawer / desktop centered modal
│   ├── all-dates-and-roster.tsx          # Collapsible extra spans + participant list
│   ├── pin-unlock-modal.tsx              # Cross-device 4-digit PIN modal
│   └── whatsapp-copy-button.tsx          # Formatted copy with fallback
├── db/
│   ├── index.ts                          # Lazy Neon HTTP + Drizzle client
│   └── schema.ts                         # PostgreSQL schema (events, availabilities)
└── lib/
    ├── dates.ts                          # Pure YYYY-MM-DD helpers & range compression
    ├── overlap.ts                        # Exact-set grouping & tie-breaking engine
    ├── crypto.ts                         # randomToken, SHA-256, scrypt, safeEqualHex
    ├── cookies.ts                        # Event-scoped HttpOnly cookie helpers
    ├── validation.ts                     # Shared Zod v4 schemas
    ├── whatsapp.ts                       # WhatsApp markdown formatters
    ├── clipboard.ts                      # Clipboard API + legacy fallback
    ├── rate-limit.ts                     # In-memory sliding-window IP limiter
    ├── event-data.ts                     # Shared sanitized event payload loader
    └── __tests__/                        # bun:test unit suites
```

---

## Testing

Run the unit test suite (covers date math, range compression, mixed discrete/multi-range overlap merging, weekend tie-breaking, year rollovers, `scrypt` PIN verification, Zod validation, and WhatsApp formatting):

```bash
bun test
```

---

## Runtime Notes

- CrewDate uses self-hosted `@fontsource-variable/*` fonts instead of `next/font/google` to avoid the Bun + Next.js 15.5 Google Fonts URL parsing issue.
- TypeScript is pinned to `5.9.x` and ESLint to `9.x` for full compatibility with Next.js 15.5.

---

## Blueprints

Original product and architecture specs live in the repository root:
- [PRD.md](./PRD.md) — Product Requirements Document
- [HLD.md](./HLD.md) — High-Level Design
- [LLD.md](./LLD.md) — Low-Level Design
- [AGENTS.md](./AGENTS.md) — Coding Agent Guidelines & Build Plan

---

Built with ❤️ by [Kaushik Chowdhury](https://github.com/Kaushik105).
