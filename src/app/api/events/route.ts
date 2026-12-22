import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { setHostCookie } from "@/lib/cookies";
import { generateRandomToken, sha256Hex } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateEventSlug } from "@/lib/slug";
import { createEventSchema } from "@/lib/validation";

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code =
    (err as { code?: string; cause?: { code?: string } }).code ??
    (err as { cause?: { code?: string } }).cause?.code;
  return code === "23505";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`create-event:${ip}`, {
    max: 10,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many events created. Please wait a moment and try again." },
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

  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event details." },
      { status: 400 }
    );
  }

  const db = getDb();
  const rawAdminToken = generateRandomToken(32);
  const adminTokenHash = sha256Hex(rawAdminToken);

  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = generateEventSlug();
    try {
      const [created] = await db
        .insert(events)
        .values({
          slug,
          title: parsed.data.title,
          description: parsed.data.description ?? null,
          adminTokenHash,
        })
        .returning({
          slug: events.slug,
          title: events.title,
          description: events.description,
        });

      const response = NextResponse.json(
        {
          slug: created.slug,
          title: created.title,
          description: created.description,
          hostClaimPath: `/e/${created.slug}/host?token=${rawAdminToken}`,
        },
        { status: 201 }
      );
      setHostCookie(response, created.slug, rawAdminToken);
      return response;
    } catch (err) {
      if (isUniqueViolation(err) && attempt < 4) {
        continue;
      }
      console.error("Failed to create event:", err);
      return NextResponse.json(
        { error: "Could not create event right now. Please try again." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    { error: "Could not generate a unique event link. Please try again." },
    { status: 500 }
  );
}
