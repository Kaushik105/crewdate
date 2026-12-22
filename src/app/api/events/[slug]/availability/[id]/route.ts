import { and, eq, ne, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { availabilities, events } from "@/db/schema";
import {
  clearEditCookie,
  readEditCookie,
  readHostToken,
} from "@/lib/cookies";
import { hashPin, safeEqualHex, sha256Hex } from "@/lib/crypto";
import {
  slugSchema,
  updateAvailabilitySchema,
  uuidSchema,
  validateDateRangeBounds,
} from "@/lib/validation";

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code =
    (err as { code?: string; cause?: { code?: string } }).code ??
    (err as { cause?: { code?: string } }).cause?.code;
  return code === "23505";
}

export async function PATCH(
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateAvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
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

  const [existing] = await db
    .select({
      id: availabilities.id,
      name: availabilities.name,
      startDate: availabilities.startDate,
      endDate: availabilities.endDate,
      editTokenHash: availabilities.editTokenHash,
      pinHash: availabilities.pinHash,
    })
    .from(availabilities)
    .where(and(eq(availabilities.id, id), eq(availabilities.eventId, event.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const editCookie = readEditCookie(cookieStore, slug);
  const isOwner =
    editCookie !== null &&
    editCookie.participantId === existing.id &&
    safeEqualHex(sha256Hex(editCookie.rawToken), existing.editTokenHash);

  if (!isOwner) {
    return NextResponse.json(
      { error: "You don't have permission to edit this entry." },
      { status: 403 }
    );
  }

  const nextStart = parsed.data.startDate ?? existing.startDate;
  const nextEnd = parsed.data.endDate ?? existing.endDate;
  const boundsCheck = validateDateRangeBounds(nextStart, nextEnd);
  if (!boundsCheck.valid) {
    return NextResponse.json({ error: boundsCheck.message }, { status: 400 });
  }

  const nextName =
    parsed.data.name !== undefined ? parsed.data.name.trim() : existing.name;

  if (parsed.data.name !== undefined) {
    const normalized = nextName.toLowerCase();
    const [duplicate] = await db
      .select({ id: availabilities.id, name: availabilities.name })
      .from(availabilities)
      .where(
        and(
          eq(availabilities.eventId, event.id),
          ne(availabilities.id, existing.id),
          sql`lower(trim(${availabilities.name})) = ${normalized}`
        )
      )
      .limit(1);

    if (duplicate) {
      return NextResponse.json(
        { error: `"${duplicate.name}" is already on this event.` },
        { status: 409 }
      );
    }
  }

  let nextPinHash = existing.pinHash;
  if (parsed.data.pin === null) {
    nextPinHash = null;
  } else if (typeof parsed.data.pin === "string") {
    nextPinHash = hashPin(parsed.data.pin);
  }

  try {
    const [updated] = await db
      .update(availabilities)
      .set({
        name: nextName,
        startDate: nextStart,
        endDate: nextEnd,
        pinHash: nextPinHash,
        updatedAt: new Date(),
      })
      .where(and(eq(availabilities.id, existing.id), eq(availabilities.eventId, event.id)))
      .returning({
        id: availabilities.id,
        name: availabilities.name,
        startDate: availabilities.startDate,
        endDate: availabilities.endDate,
        pinHash: availabilities.pinHash,
      });

    return NextResponse.json({
      participant: {
        id: updated.id,
        name: updated.name,
        startDate: updated.startDate,
        endDate: updated.endDate,
        hasPin: updated.pinHash !== null,
      },
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json(
        { error: "That name is already taken on this event." },
        { status: 409 }
      );
    }
    console.error("Failed to update availability:", err);
    return NextResponse.json(
      { error: "Could not update your dates right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await context.params;
  if (
    !slugSchema.safeParse(slug).success ||
    !uuidSchema.safeParse(id).success
  ) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  const db = getDb();
  const [event] = await db
    .select({
      id: events.id,
      slug: events.slug,
      adminTokenHash: events.adminTokenHash,
    })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const [existing] = await db
    .select({
      id: availabilities.id,
      editTokenHash: availabilities.editTokenHash,
    })
    .from(availabilities)
    .where(and(eq(availabilities.id, id), eq(availabilities.eventId, event.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const editCookie = readEditCookie(cookieStore, slug);
  const hostToken = readHostToken(cookieStore, slug);

  const isOwner =
    editCookie !== null &&
    editCookie.participantId === existing.id &&
    safeEqualHex(sha256Hex(editCookie.rawToken), existing.editTokenHash);

  const isHost =
    hostToken !== null &&
    safeEqualHex(sha256Hex(hostToken), event.adminTokenHash);

  if (!isOwner && !isHost) {
    return NextResponse.json(
      { error: "You don't have permission to delete this entry." },
      { status: 403 }
    );
  }

  try {
    await db
      .delete(availabilities)
      .where(and(eq(availabilities.id, existing.id), eq(availabilities.eventId, event.id)));

    const response = NextResponse.json({ deletedId: existing.id });
    if (isOwner) {
      clearEditCookie(response, event.slug);
    }
    return response;
  } catch (err) {
    console.error("Failed to delete availability:", err);
    return NextResponse.json(
      { error: "Could not delete this entry right now." },
      { status: 500 }
    );
  }
}
