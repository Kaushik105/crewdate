import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { availabilities, events } from "@/db/schema";
import { readEditCookie, readHostToken } from "@/lib/cookies";
import { safeEqualHex, sha256Hex } from "@/lib/crypto";
import { normalizeDates } from "@/lib/dates";
import { computeOverlapSpans } from "@/lib/overlap";
import type { EventPayload, SanitizedParticipant } from "@/lib/types";

export async function getEventPayloadBySlug(
  slug: string
): Promise<EventPayload | null> {
  const db = getDb();
  const [event] = await db
    .select({
      id: events.id,
      slug: events.slug,
      title: events.title,
      description: events.description,
      adminTokenHash: events.adminTokenHash,
      hostParticipantId: events.hostParticipantId,
      createdAt: events.createdAt,
    })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) return null;

  const rows = await db
    .select({
      id: availabilities.id,
      name: availabilities.name,
      dates: availabilities.dates,
      editTokenHash: availabilities.editTokenHash,
      pinHash: availabilities.pinHash,
    })
    .from(availabilities)
    .where(eq(availabilities.eventId, event.id))
    .orderBy(asc(availabilities.createdAt), asc(availabilities.name));

  const cookieStore = await cookies();
  const hostToken = readHostToken(cookieStore, slug);
  const editCookie = readEditCookie(cookieStore, slug);

  const isHostCookieValid =
    hostToken !== null &&
    safeEqualHex(sha256Hex(hostToken), event.adminTokenHash);

  let myParticipantId: string | null = null;
  if (editCookie) {
    const matched = rows.find((r) => r.id === editCookie.participantId);
    if (
      matched &&
      safeEqualHex(sha256Hex(editCookie.rawToken), matched.editTokenHash)
    ) {
      myParticipantId = matched.id;
    }
  }

  const isHost =
    isHostCookieValid ||
    (event.hostParticipantId !== null &&
      myParticipantId === event.hostParticipantId);

  // Strictly sanitize — never leak adminTokenHash, editTokenHash, or pinHash
  const participants: SanitizedParticipant[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    dates: normalizeDates(row.dates ?? []),
    hasPin: row.pinHash !== null,
  }));

  const spans = computeOverlapSpans(participants);

  return {
    event: {
      slug: event.slug,
      title: event.title,
      description: event.description,
      createdAt: event.createdAt.toISOString(),
    },
    viewer: {
      isHost,
      myParticipantId,
    },
    participants,
    spans,
    totalParticipants: participants.length,
  };
}
