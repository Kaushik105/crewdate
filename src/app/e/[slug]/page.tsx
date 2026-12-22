import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventWorkspace } from "@/components/event-workspace";
import { getEventPayloadBySlug } from "@/lib/event-data";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  if (!slugSchema.safeParse(slug).success) {
    return { title: "Event Not Found — CrewDate" };
  }
  try {
    const payload = await getEventPayloadBySlug(slug);
    if (!payload) return { title: "Event Not Found — CrewDate" };
    return {
      title: `${payload.event.title} — CrewDate`,
      description:
        payload.event.description ??
        "Pick the dates you're available and find the best day to meet.",
    };
  } catch {
    return { title: "CrewDate" };
  }
}

export default async function EventPage(context: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ host?: string }>;
}) {
  const { slug } = await context.params;
  const { host } = await context.searchParams;

  if (!slugSchema.safeParse(slug).success) {
    notFound();
  }

  const payload = await getEventPayloadBySlug(slug);
  if (!payload) {
    notFound();
  }

  return (
    <EventWorkspace
      initialData={payload}
      invalidHostParam={host === "invalid"}
    />
  );
}
