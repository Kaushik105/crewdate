import { NextResponse } from "next/server";
import { getEventPayloadBySlug } from "@/lib/event-data";
import { slugSchema } from "@/lib/validation";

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
