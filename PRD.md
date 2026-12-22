# `PRD.md` — Product Requirements Document

## 1. Overview & Problem Statement
Friends studying or working outside their hometown struggle to pick a common day to meet and play when visiting during breaks. WhatsApp polls break down across multi-week windows: too many options, mental math to find peak overlap, and invisible or troll votes.

**CrewDate** is a zero-login, mobile-first web app where a host creates a shareable event link, each friend selects a single continuous date range when they are in town, and everyone immediately sees the top overlapping dates, who is in or missing on any date, and a one-tap summary formatted for WhatsApp.

## 2. Product Principles
* **Zero-friction entry:** No accounts, no OAuth, no email/phone verification. Opening a link inside WhatsApp's in-app browser to submitting dates must take under 15 seconds.
* **Single simple rule:** Every date inside a friend's selected range (inclusive) means **available**; every date outside means **unavailable**.
* **Tactile Neo-Brutalist craft:** Because the core logic is simple, visual polish, micro-interactions, and mobile responsiveness are the product's defining traits.
* **Honest social trust + real backend guardrails:** Anyone with the link can join, but nobody can silently overwrite another friend's dates.

## 3. Core User Flows

### Flow A: Host Creates an Event (`/`)
1. Host lands on `/` and sees a punchy Neo-Brutalist creation card.
2. Host enters **Event Name** (required, 2–60 chars, e.g., *"Winter Break Match"*) and optional **Short Note** (max 140 chars, e.g., *"Drop your dates in town"*).
3. Host taps **Create Event**.
4. App creates the event, sets an `HttpOnly` host cookie, and redirects to `/e/[slug]`.
5. A dismissible banner appears at the top of `/e/[slug]` for the host with two actions:
   * **Copy WhatsApp Invite Link** (copies `/e/[slug]` + friendly invite text).
   * **Copy Private Host Link** (one-time secret claim link so the host can moderate from another device later).

### Flow B: Friend Submits Availability (`/e/[slug]`)
1. Friend taps the link in WhatsApp.
2. Page opens directly to the event header (`title`, optional `note`, response count badge) and the **Add Your Dates** card.
3. Friend enters **Your Name** (2–30 chars), taps a **Start Date** and **End Date** on an open-calendar range picker (past dates disabled; single-day selection allowed where `start === end`; max 90 days), and optionally enters a **4-digit PIN** (*"Optional — lets you edit from another device"*).
4. Friend taps **Lock In Dates**.
5. Submission card smoothly collapses into a compact status bar: `You're in as Rahul (Dec 24 – Jan 2) · [Edit]`.
6. Results section updates immediately to reflect the new overlap.

### Flow C: Returning Friend Edits or Deletes Dates
* **Same browser (silent cookie):** Page detects the user's `HttpOnly` edit cookie automatically and renders their compact status bar with an **Edit** button (updates range or deletes their own entry). No PIN required.
* **Different browser / device:** Friend taps **"Edit an existing entry"** (or types a name that already exists on the event):
  * If that entry has a PIN: A Neo-Brutalist 4-digit PIN modal opens. Valid PIN unlocks the entry and attaches a fresh `HttpOnly` edit cookie to the new browser.
  * If that entry has no PIN: UI shows a clear non-destructive notice: *"This entry is locked to the device that created it. Open the link on your original browser or ask the host to remove it."*

### Flow D: Exploring Results & Copying to WhatsApp
1. **Ranked Top 3 Best Dates** render as bold, color-coded cards (Gold/Yellow for `#1`, Mint for `#2`, Lavender/Sky for `#3`).
   * Consecutive calendar days with the **exact same set of available participants** are grouped into a single span card (e.g., `Dec 27 – Dec 29 · 8/10 players`).
   * Single-day spans render with weekday (e.g., `Sun, Dec 28 · 8/10 players`).
   * Each card includes a chunky progress bar (`available / total respondents`) and a quick hint (`Tap to see who's in`).
2. **Tap any card** → opens a mobile bottom drawer (desktop modal/side panel) listing:
   * **Who's In** (green Neo-Brutalist badges).
   * **Who's Missing** (coral/muted badges).
   * Exact dates covered by that span.
3. **See All Dates & Everyone's Ranges:** Collapsible section below the Top 3 showing:
   * Remaining overlapping date spans (`#4` onward).
   * Full participant list showing each friend's name, their selected range (`Dec 24 – Jan 2`), a small lock/PIN indicator if PIN-protected, and a **Delete** button visible *only* to the authenticated Host (or on the user's own row).
4. **Sticky / Prominent "Copy for WhatsApp" Button:** Copies a formatted plain-text summary using WhatsApp's `*bold*` markdown and shows instant tactile toast feedback (`Copied!`).

## 4. Visual Design System — Neo-Brutalism

| Token | Value / Rule | Usage |
| :--- | :--- | :--- |
| **Canvas Background** | `#FFFDF5` (Warm Off-White) with subtle optional `24px` dot-grid pattern (`#E5E0D5`) | Page background so bright cards pop cleanly |
| **Surface / Card** | `#FFFFFF` | Forms, drawers, secondary cards |
| **Primary Accent (Rank #1 / CTA)** | `#FFE500` (Punchy Yellow) | Primary action buttons, `#1` Best Date card |
| **Secondary Accent (Rank #2 / In)** | `#7BF1A8` (Neo Mint) | `#2` Best Date card, "Who's In" pills, success states |
| **Tertiary Accent (Rank #3)** | `#C4B5FD` (Soft Lavender) or `#7DD3FC` (Sky) | `#3` Best Date card, info badges |
| **Alert / Missing Accent** | `#FF6B6B` (Bright Coral) | "Who's Missing" pills, delete buttons, errors |
| **Ink / Borders** | `#111111` (Near-Black) | All text, icons (`strokeWidth={2.5}`), borders, shadows |
| **Border Width** | `2px solid #111111` (small pills/inputs), `3px solid #111111` (cards/buttons) | Signature comic-book framing |
| **Hard Shadow** | `4px 4px 0px 0px #111111` (cards), `3px 3px 0px 0px #111111` (buttons) | Zero blur radius |
| **Press Physics** | On `:active`, `translate(3px, 3px)` + shadow reduces to `0px 0px` | Physical arcade-button tactile feel |
| **Radius** | `10px`–`12px` (`rounded-xl`) on cards, `8px` (`rounded-lg`) on buttons/inputs | Playful cartoon feel without looking overly bubbly |
| **Typography** | Display/Headings: `Space Grotesk` or `Bricolage Grotesque` (700/800); Body: `Plus Jakarta Sans` or `DM Sans` (500/600) | High legibility on small phone screens |

## 5. Edge Cases & Empty States
* **0 responses yet:** Show an inviting empty results state (*"No dates locked in yet — be the first!"*) instead of blank cards.
* **1 response:** Show that friend's range as `#1` (`1/1 player`) with a prompt to share the link.
* **Zero overlap between friends:** Still rank spans naturally (`1/N players`) and show a playful notice (*"No overlap yet — everyone's on different timelines!"*).
* **Single-day availability:** Tapping the same day twice (or tapping once and submitting) sets `start_date === end_date`.
* **Duplicate name (case-insensitive):** `Rahul`, `rahul`, and ` Rahul ` collide; prompt the user to unlock that existing entry (if PIN-set) or pick a distinct display name (e.g., `Rahul S.`).
* **WhatsApp in-app browser quirks:** Clipboard API (`navigator.clipboard.writeText`) can occasionally fail inside older mobile webviews; provide a fallback hidden `textarea` + `document.execCommand('copy')` so "Copy for WhatsApp" never breaks.

## 6. Non-Goals (Out of Scope for v1)
* Hourly time slots or time-of-day availability.
* User accounts, passwords, email magic links, or SMS OTP.
* Multiple disconnected ranges per person (e.g., excluding one day in the middle).
* Push notifications or automated WhatsApp bot integration.
