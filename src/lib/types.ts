import type { OverlapSpan } from "@/lib/overlap";

export interface SanitizedParticipant {
  id: string;
  name: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  hasPin: boolean;
}

export interface EventSummary {
  slug: string;
  title: string;
  description: string | null;
  createdAt: string;
}

export interface EventViewer {
  isHost: boolean;
  myParticipantId: string | null;
}

export interface EventPayload {
  event: EventSummary;
  viewer: EventViewer;
  participants: SanitizedParticipant[];
  spans: OverlapSpan[];
  totalParticipants: number;
}
