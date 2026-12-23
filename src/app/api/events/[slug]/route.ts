import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { availabilities, events } from "@/db/schema";
import { readEditCookie, readHostToken } from "@/lib/cookies";
import { safeEqualHex, sha256Hex } from "@/lib/crypto";
import { getEventPayloadBySlug } from "@/lib/event-data";
import { createEventSchema, slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slugSchema.safeParse(slug).success) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  try {
    const payload = await getEventPayloadBySlug(slug);
    if (!payload) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Failed to load event:", err);
    return NextResponse.json(
      { error: "Could not load event right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slugSchema.safeParse(slug).success) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event details." },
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

  const cookieStore = await cookies();
  const hostToken = readHostToken(cookieStore, slug);
  const editCookie = readEditCookie(cookieStore, slug);

  const isHostCookieValid =
    hostToken !== null &&
    safeEqualHex(sha256Hex(hostToken), event.adminTokenHash);

  let isHostViaParticipant = false;
  if (
    !isHostCookieValid &&
    event.hostParticipantId !== null &&
    editCookie !== null &&
    editCookie.participantId === event.hostParticipantId
  ) {
    const [hostParticipant] = await db
      .select({ editTokenHash: availabilities.editTokenHash })
      .from(availabilities)
      .where(
        and(
          eq(availabilities.id, event.hostParticipantId),
          eq(availabilities.eventId, event.id)
        )
      )
      .limit(1);
    isHostViaParticipant =
      hostParticipant !== undefined &&
      safeEqualHex(
        sha256Hex(editCookie.rawToken),
        hostParticipant.editTokenHash
      );
  }

  if (!isHostCookieValid && !isHostViaParticipant) {
    return NextResponse.json(
      { error: "Only the host can edit event details." },
      { status: 403 }
    );
  }

  try {
    const [updated] = await db
      .update(events)
      .set({
        title: parsed.data.title,
        description: parsed.data.description ?? null,
      })
      .where(eq(events.id, event.id))
      .returning({
        slug: events.slug,
        title: events.title,
        description: events.description,
        createdAt: events.createdAt,
      });

    return NextResponse.json({
      event: {
        slug: updated.slug,
        title: updated.title,
        description: updated.description,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Failed to update event:", err);
    return NextResponse.json(
      { error: "Could not update event right now." },
      { status: 500 }
    );
  }
}
