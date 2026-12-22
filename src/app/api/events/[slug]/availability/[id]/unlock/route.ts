import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { availabilities, events } from "@/db/schema";
import { setEditCookie } from "@/lib/cookies";
import { generateRandomToken, sha256Hex, verifyPin } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  MAX_PIN_ATTEMPTS,
  PIN_LOCKOUT_MINUTES,
  slugSchema,
  unlockPinSchema,
  uuidSchema,
} from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await context.params;
  if (
    !slugSchema.safeParse(slug).success ||
    !uuidSchema.safeParse(id).success
  ) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`pin-unlock:${ip}`, {
    max: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many PIN attempts. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = unlockPinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a 4-digit PIN." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [event] = await db
    .select({ id: events.id, slug: events.slug })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const [row] = await db
    .select({
      id: availabilities.id,
      name: availabilities.name,
      startDate: availabilities.startDate,
      endDate: availabilities.endDate,
      pinHash: availabilities.pinHash,
      pinFailedAttempts: availabilities.pinFailedAttempts,
      pinLockedUntil: availabilities.pinLockedUntil,
    })
    .from(availabilities)
    .where(and(eq(availabilities.id, id), eq(availabilities.eventId, event.id)))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  if (!row.pinHash) {
    return NextResponse.json(
      {
        error:
          "This entry is locked to the device that created it. Open the link on your original browser or ask the host to remove it.",
      },
      { status: 400 }
    );
  }

  const now = new Date();
  if (row.pinLockedUntil && row.pinLockedUntil > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((row.pinLockedUntil.getTime() - now.getTime()) / 1000)
    );
    return NextResponse.json(
      {
        error:
          "Too many wrong PIN guesses. This entry is temporarily locked for 15 minutes.",
        lockedUntil: row.pinLockedUntil.toISOString(),
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSeconds) },
      }
    );
  }

  // If a previous lockout has expired, treat this as attempt 0 -> 1
  const currentAttempts =
    row.pinLockedUntil && row.pinLockedUntil <= now ? 0 : row.pinFailedAttempts;

  const isValid = verifyPin(parsed.data.pin, row.pinHash);
  if (!isValid) {
    const nextAttempts = currentAttempts + 1;
    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      const lockedUntil = new Date(now.getTime() + PIN_LOCKOUT_MINUTES * 60_000);
      await db
        .update(availabilities)
        .set({
          pinFailedAttempts: nextAttempts,
          pinLockedUntil: lockedUntil,
          updatedAt: now,
        })
        .where(eq(availabilities.id, row.id));

      return NextResponse.json(
        {
          error:
            "Too many wrong PIN guesses. Locked for 15 minutes to keep this entry safe.",
          lockedUntil: lockedUntil.toISOString(),
          remainingAttempts: 0,
        },
        {
          status: 429,
          headers: { "Retry-After": String(PIN_LOCKOUT_MINUTES * 60) },
        }
      );
    }

    await db
      .update(availabilities)
      .set({
        pinFailedAttempts: nextAttempts,
        pinLockedUntil: null,
        updatedAt: now,
      })
      .where(eq(availabilities.id, row.id));

    const remainingAttempts = MAX_PIN_ATTEMPTS - nextAttempts;
    return NextResponse.json(
      {
        error: `Wrong PIN. ${remainingAttempts} ${
          remainingAttempts === 1 ? "attempt" : "attempts"
        } left before lockout.`,
        remainingAttempts,
      },
      { status: 401 }
    );
  }

  // Valid PIN: rotate edit token hash and issue fresh HttpOnly cookie
  const freshEditToken = generateRandomToken(32);
  const freshEditTokenHash = sha256Hex(freshEditToken);

  await db
    .update(availabilities)
    .set({
      editTokenHash: freshEditTokenHash,
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      updatedAt: now,
    })
    .where(eq(availabilities.id, row.id));

  const response = NextResponse.json({
    unlocked: true,
    participant: {
      id: row.id,
      name: row.name,
      startDate: row.startDate,
      endDate: row.endDate,
      hasPin: true,
    },
  });
  setEditCookie(response, event.slug, row.id, freshEditToken);
  return response;
}
