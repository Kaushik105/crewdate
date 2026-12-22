# `HLD.md` — High-Level Design

## 1. Tech Stack
* **Framework:** Next.js (App Router) + TypeScript (strict mode).
* **Styling & UI:** Tailwind CSS + Radix UI / Shadcn primitives styled with Neo-Brutalist tokens (`neobrutalism.dev` patterns) + `lucide-react` icons + `vaul` (or Radix Dialog/Sheet) for silky mobile bottom drawers.
* **Calendar:** `react-day-picker` v9 in `mode="range"` with custom Neo-Brutalist range styling.
* **Database & ORM:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM.
* **Validation:** Zod for all API request bodies, query params, and env vars.
* **ID Generation:** `nanoid` (URL-safe lowercase alphanumeric alphabet) for event slugs.

## 2. Application Architecture & Route Map

| Route / Endpoint | Type | Responsibility |
| :--- | :--- | :--- |
| `/` | Page (RSC + Client Form) | Landing page + Host Event Creation form |
| `/e/[slug]` | Page (RSC shell + Client Workspace) | Main shared event page (entry form, Top 3 cards, drawer, full list, WhatsApp copy) |
| `/e/[slug]/host` | Route Handler (`GET`) | Validates `?token=...`, sets `HttpOnly` host cookie, and `302` redirects to clean `/e/[slug]` |
| `/api/events` | `POST` | Creates an event, sets host cookie, returns `{ slug, hostClaimUrl }` |
| `/api/events/[slug]` | `GET` | Fetches event metadata, sanitized participants list, viewer's session flags (`isHost`, `myParticipantId`), and precomputed ranked overlap spans |
| `/api/events/[slug]/availability` | `POST` | Submits a friend's range (and optional PIN), sets `HttpOnly` edit cookie |
| `/api/events/[slug]/availability/[id]` | `PATCH`, `DELETE` | Updates or deletes an entry (authorized via edit cookie OR host cookie) |
| `/api/events/[slug]/availability/[id]/unlock` | `POST` | Verifies 4-digit PIN with lockout protection; rotates/issues `HttpOnly` edit cookie for the requesting browser |

## 3. Authentication & Authorization Model (Option B)

The app uses a **3-layer login-less authorization model** enforced strictly on the server:

1. **Capability URLs:** Events are addressable only via a 10-character random slug (`/e/k9x2m7pq4z`), preventing sequential enumeration.
2. **Silent Browser Ownership (`HttpOnly` Cookie):**
   * On `POST /availability`, the server generates a 32-byte cryptographically random `edit_token`, stores `SHA-256(edit_token)` in Neon, and sets an `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookie scoped to `/`.
   * On `GET /api/events/[slug]`, the server inspects the cookie and tells the UI which `participantId` belongs to this browser (`myParticipantId`), never exposing any token hash.
3. **Optional Cross-Device 4-Digit PIN:**
   * If a friend supplies a 4-digit PIN on submission, the server hashes it using Node's `crypto.scrypt` with a unique 16-byte random salt.
   * From any other browser, calling `POST .../unlock` with the correct PIN verifies the `scrypt` hash, generates a **fresh** `edit_token` (updating `edit_token_hash` in DB), sets the `HttpOnly` cookie on the new browser, and resets `pin_failed_attempts` to `0`.
   * **Brute-force lockout:** Every wrong PIN increments `pin_failed_attempts`. At 5 consecutive failures, `pin_locked_until` is set to `NOW() + 15 minutes` and further unlock attempts return `429 Too Many Requests`.
4. **Host Admin Moderation (Zero-Leak Claim Pattern):**
   * Creating an event generates a 32-byte `admin_token`, stores `SHA-256(admin_token)` on the `events` table, and sets the host cookie immediately.
   * The copyable Private Host Link points to `/e/[slug]/host?token=<raw_admin_token>`. Visiting it validates the token, sets the `HttpOnly` host cookie, and immediately `302`-redirects to `/e/[slug]` so the secret never lingers in the browser's URL bar or history copy-paste.
   * Host privileges allow `DELETE` on any participant row within that event (to clean up trolls or duplicates).

## 4. Overlap Computation Strategy
* **Store ranges, compute overlaps in memory.** Each participant owns exactly **1 row** (`start_date`, `end_date`).
* With the hard cap of **50 participants** and **90 days max range**, expanding ranges into a date map takes under 1 millisecond on the server.
* **Why server-side computation:** Computing the ranked spans in a pure TypeScript module shared by `GET /api/events/[slug]` ensures consistent tie-breaking, deterministic testing, and instant rendering on low-end mobile phones.

## 5. Abuse & Database Protection
* **Hard caps:** Max 50 participants per event; max 90 days per date range; `start_date` cannot be earlier than yesterday (1-day buffer to avoid timezone-edge rejections around midnight IST/UTC) and `end_date` cannot exceed 365 days from today.
* **Rate limiting:** Lightweight sliding-window IP rate limiter (in-memory LRU for single-node or Upstash/Neon lightweight check, e.g., 10 writes per minute per IP on `POST /api/events`, `POST /availability`, and `POST /unlock`).
