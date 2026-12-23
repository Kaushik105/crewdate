import { and, count, eq, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { availabilities, events } from "@/db/schema";
import { readHostToken, setEditCookie } from "@/lib/cookies";
import {
  generateRandomToken,
  hashPin,
  safeEqualHex,
  sha256Hex,
} from "@/lib/crypto";
import { normalizeDates } from "@/lib/dates";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createAvailabilitySchema,
  MAX_PARTICIPANTS_PER_EVENT,
  slugSchema,
} from "@/lib/validation";

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code =
    (err as { code?: string; cause?: { code?: string } }).code ??
    (err as { cause?: { code?: string } }).cause?.code;
  return code === "23505";
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slugSchema.safeParse(slug).success) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`submit-availability:${ip}`, {
    max: 15,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute and try again." },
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

  const parsed = createAvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid dates or name." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [event] = await db
    .select({
      id: events.id,
      slug: events.slug,
      adminTokenHash: events.adminTokenHash,
      hostParticipantId: events.hostParticipantId,
    })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const normalizedName = parsed.data.name.trim().toLowerCase();

  // Check duplicate name first so we can return existingParticipantId + hasPin
  const [existing] = await db
    .select({
      id: availabilities.id,
      name: availabilities.name,
      pinHash: availabilities.pinHash,
    })
    .from(availabilities)
    .where(
      and(
        eq(availabilities.eventId, event.id),
        sql`lower(trim(${availabilities.name})) = ${normalizedName}`
      )
    )
    .limit(1);

  if (existing) {
    return NextResponse.json(
      {
        error: `"${existing.name}" is already on this event.`,
        existingParticipantId: existing.id,
        existingName: existing.name,
        hasPin: existing.pinHash !== null,
      },
      { status: 409 }
    );
  }

  // Enforce max 50 participants per event
  const [{ total }] = await db
    .select({ total: count() })
    .from(availabilities)
    .where(eq(availabilities.eventId, event.id));

  if (Number(total) >= MAX_PARTICIPANTS_PER_EVENT) {
    return NextResponse.json(
      {
        error: `This event has reached the maximum of ${MAX_PARTICIPANTS_PER_EVENT} friends.`,
      },
      { status: 422 }
    );
  }

  const rawEditToken = generateRandomToken(32);
  const editTokenHash = sha256Hex(rawEditToken);
  const pinHash = parsed.data.pin ? hashPin(parsed.data.pin) : null;

  try {
    const [inserted] = await db
      .insert(availabilities)
      .values({
        eventId: event.id,
        name: parsed.data.name.trim(),
        dates: parsed.data.dates,
        editTokenHash,
        pinHash,
      })
      .returning({
        id: availabilities.id,
        name: availabilities.name,
        dates: availabilities.dates,
        pinHash: availabilities.pinHash,
      });

    // If the verified host is submitting their own entry and no host participant
    // is linked yet, link it so unlocking their PIN on another device grants Host too.
    if (!event.hostParticipantId) {
      const cookieStore = await cookies();
      const hostToken = readHostToken(cookieStore, slug);
      const isHostCookieValid =
        hostToken !== null &&
        safeEqualHex(sha256Hex(hostToken), event.adminTokenHash);
      if (isHostCookieValid) {
        await db
          .update(events)
          .set({ hostParticipantId: inserted.id })
          .where(
            and(eq(events.id, event.id), isNull(events.hostParticipantId))
          );
      }
    }

    const response = NextResponse.json(
      {
        participant: {
          id: inserted.id,
          name: inserted.name,
          dates: normalizeDates(inserted.dates),
          hasPin: inserted.pinHash !== null,
        },
      },
      { status: 201 }
    );
    setEditCookie(response, event.slug, inserted.id, rawEditToken);
    return response;
  } catch (err) {
    if (isUniqueViolation(err)) {
      const [conflict] = await db
        .select({
          id: availabilities.id,
          name: availabilities.name,
          pinHash: availabilities.pinHash,
        })
        .from(availabilities)
        .where(
          and(
            eq(availabilities.eventId, event.id),
            sql`lower(trim(${availabilities.name})) = ${normalizedName}`
          )
        )
        .limit(1);

      return NextResponse.json(
        {
          error: conflict
            ? `"${conflict.name}" is already on this event.`
            : "That name is already taken on this event.",
          existingParticipantId: conflict?.id ?? null,
          existingName: conflict?.name ?? null,
          hasPin: conflict ? conflict.pinHash !== null : false,
        },
        { status: 409 }
      );
    }

    console.error("Failed to save availability:", err);
    return NextResponse.json(
      { error: "Could not save your dates right now." },
      { status: 500 }
    );
  }
}
