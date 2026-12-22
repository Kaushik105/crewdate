# `AGENTS.md` — Coding Agent Instructions & Execution Plan

## 1. Mission & Stack Locks
Build **CrewDate**, a zero-login Neo-Brutalist date-range overlap finder for friend groups, strictly following `PRD.md`, `HLD.md`, and `LLD.md`.

* **Locked Stack:** Next.js (App Router), TypeScript (`strict: true`), Tailwind CSS, Radix UI / Shadcn primitives, `react-day-picker`, `lucide-react`, `vaul` (drawer), Drizzle ORM, Neon PostgreSQL (`@neondatabase/serverless`), Zod, `nanoid`.
* **Do NOT** introduce NextAuth, Clerk, Supabase, Prisma, or any login/email/phone flow.
* **Do NOT** add hourly time selectors. Dates only.

## 2. Non-Negotiable Engineering Guardrails
1. **Zero Timezone Drift:** Never call `.toISOString()` on user-selected dates. Use `src/lib/dates.ts` exclusively so every calendar date stays a pure `YYYY-MM-DD` string from `react-day-picker` → Zod → Drizzle `date(..., { mode: "string" })` → overlap engine → UI formatter.
2. **Server-Enforced Auth Always:** Every `PATCH`, `DELETE`, and `unlock` endpoint must verify the `HttpOnly` cookie or `scrypt` PIN on the server. Never trust a client-supplied `participantId` or `isHost` boolean.
3. **Never Leak Secrets:** Never return `adminTokenHash`, `editTokenHash`, or `pinHash` in any API response or RSC prop. Ensure `/e/[slug]/host?token=...` performs a `302` redirect to `/e/[slug]` immediately after setting the cookie.
4. **Neo-Brutalist Craft & Mobile Polish:**
   * All primary interactive surfaces must have `2px`–`3px` `#111111` borders, zero-blur offset shadows (`4px 4px 0 #111111`), and `:active` press-translation physics.
   * Test mobile layout at `375px` width (WhatsApp in-app browser size): calendar must fit cleanly without horizontal overflow, tap targets at least `44px`, and span detail opens in a bottom drawer on mobile.
   * Implement clipboard copy with a graceful fallback when `navigator.clipboard` is unavailable.
5. **No Over-Engineering:** Keep code modular, readable, and minimal. No global state libraries (Redux/Zustand) needed—React state + clean API fetches + `router.refresh()` / local state updates are plenty.

## 3. Phased Build Order
Execute in this exact sequence, verifying each milestone before moving to the next:

1. **Milestone 1 — Project Setup & Neo-Brutalist Foundation**
   * Initialize Next.js + TypeScript + Tailwind CSS + Drizzle + Neon config.
   * Configure fonts (`Space Grotesk` + `Plus Jakarta Sans`), `#FFFDF5` canvas background, and reusable Neo-Brutalist UI primitives (`Button`, `Card`, `Input`, `Badge`, `Drawer`, `Modal`, `Toast`).
2. **Milestone 2 — Pure Logic & Unit Tests First**
   * Implement `src/lib/dates.ts`, `src/lib/overlap.ts`, `src/lib/crypto.ts`, `src/lib/whatsapp.ts`, and `src/lib/validation.ts`.
   * Write unit tests (Vitest) covering: single-day ranges, exact-set consecutive merging (verifying two adjacent days with the *same count* but *different people* do NOT merge), weekend tie-breaking, month/year rollover (`Dec 30` → `Jan 2`), and `scrypt` PIN verification.
3. **Milestone 3 — Database & Backend API Routes**
   * Write `src/db/schema.ts` and push/migrate to Neon.
   * Build all API route handlers and `/e/[slug]/host/route.ts` with Zod validation, cookie helpers, PIN lockout (`429`), duplicate name `409` handling, and rate limiting.
4. **Milestone 4 — Host Creation Flow (`/`)**
   * Build the Neo-Brutalist landing/creation page connected to `POST /api/events`, redirecting straight to `/e/[slug]` with the dismissible host banner.
5. **Milestone 5 — Shared Event Workspace (`/e/[slug]`)**
   * Build `AvailabilityForm` with `react-day-picker` (`mode="range"`), collapsed returning-user bar, duplicate-name PIN unlock modal, Top 3 cards, tap-to-open `SpanDetailDrawer`, collapsible all-dates & roster view (with host-only delete), and `WhatsAppCopyButton`.
6. **Milestone 6 — Polish & End-to-End Verification**
   * Audit loading skeletons, inline error states, empty states, keyboard accessibility, and `375px` mobile responsiveness.
   * Run `tsc --noEmit`, lint, and unit tests.

## 4. Definition of Done Checklist
* [ ] Creating an event redirects to `/e/[slug]`, sets host cookie, and offers Copy Invite Link + Copy Private Host Link.
* [ ] Opening the Private Host Link in an incognito browser grants host delete controls and immediately strips `?token=...` from the URL via `302`.
* [ ] Submitting dates sets an `HttpOnly` edit cookie; reloading shows the collapsed *"You're in as [Name] · [Edit]"* bar automatically.
* [ ] Attempting to `PATCH` or `DELETE` another user's entry from a different browser returns `403`.
* [ ] Unlocking a PIN-protected entry from a different browser succeeds with the right 4-digit PIN, issues a new cookie, and locks out for 15 minutes (`429`) after 5 wrong guesses.
* [ ] Adjacent dates with identical participant sets merge cleanly (including across Dec 31 → Jan 1), while adjacent dates with the same count but different participants stay separate.
* [ ] Tapping any Top 3 card displays exact **Who's In** and **Who's Missing** lists.
* [ ] One-tap **Copy for WhatsApp** copies valid `*bold*` text and works across mobile and desktop browsers.
* [ ] Zero horizontal scroll at `375px` viewport width; `npm run build` and all unit tests pass with zero TypeScript errors.
