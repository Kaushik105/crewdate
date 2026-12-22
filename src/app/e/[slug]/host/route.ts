import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { setHostCookie } from "@/lib/cookies";
import { safeEqualHex, sha256Hex } from "@/lib/crypto";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanEventUrl = new URL(`/e/${encodeURIComponent(slug)}`, request.url);

  if (!slugSchema.safeParse(slug).success) {
    return NextResponse.redirect(new URL("/", request.url), 302);
  }

  const rawToken = request.nextUrl.searchParams.get("token");
  if (!rawToken) {
    cleanEventUrl.searchParams.set("host", "invalid");
    return NextResponse.redirect(cleanEventUrl, 302);
  }

  try {
    const db = getDb();
    const [event] = await db
      .select({
        slug: events.slug,
        adminTokenHash: events.adminTokenHash,
      })
      .from(events)
      .where(eq(events.slug, slug))
      .limit(1);

    if (!event) {
      return NextResponse.redirect(new URL("/", request.url), 302);
    }

    const valid = safeEqualHex(sha256Hex(rawToken), event.adminTokenHash);
    if (!valid) {
      cleanEventUrl.searchParams.set("host", "invalid");
      return NextResponse.redirect(cleanEventUrl, 302);
    }

    // Immediate 302 redirect strips ?token=... from the address bar and history
    const response = NextResponse.redirect(cleanEventUrl, 302);
    setHostCookie(response, event.slug, rawToken);
    return response;
  } catch (err) {
    console.error("Failed to claim host session:", err);
    cleanEventUrl.searchParams.set("host", "invalid");
    return NextResponse.redirect(cleanEventUrl, 302);
  }
}
