import { formatDateRange } from "@/lib/dates";
import type { OverlapSpan } from "@/lib/overlap";

export interface NamedParticipant {
  id: string;
  name: string;
}

/**
 * Format missing names list compactly for WhatsApp:
 * - 0 missing: "(Everyone's in!)"
 * - 1..3 missing: "(Missing: Amit, Riya, Dev)"
 * - >3 missing: "(Missing: Amit, Riya +2 more)"
 */
function formatMissingClause(missingNames: string[]): string {
  if (missingNames.length === 0) {
    return "(Everyone's in!)";
  }
  if (missingNames.length <= 3) {
    return `(Missing: ${missingNames.join(", ")})`;
  }
  const extra = missingNames.length - 2;
  return `(Missing: ${missingNames[0]}, ${missingNames[1]} +${extra} more)`;
}

/**
 * Build a WhatsApp-ready summary message using *bold* markdown for the Top 3 spans.
 */
export function buildWhatsAppSummary(params: {
  title: string;
  spans: OverlapSpan[];
  participants: NamedParticipant[];
  eventUrl: string;
}): string {
  const { title, spans, participants, eventUrl } = params;
  const nameById = new Map(participants.map((p) => [p.id, p.name]));
  const topSpans = spans.slice(0, 3);

  const lines: string[] = [];

  if (topSpans.length === 0) {
    lines.push(`*${title.trim()}*`);
    lines.push("");
    lines.push("No dates locked in yet — drop your dates so we can pick the best day!");
    lines.push("");
    lines.push(eventUrl);
    return lines.join("\n");
  }

  lines.push(`*${title.trim()} — Best Dates*`);
  lines.push("");

  topSpans.forEach((span, idx) => {
    const label = formatDateRange(span.startDate, span.endDate);
    const unit = span.totalCount === 1 ? "player" : "players";
    const missingNames = span.missingIds
      .map((id) => nameById.get(id))
      .filter((name): name is string => Boolean(name));
    const missingClause = formatMissingClause(missingNames);
    lines.push(
      `${idx + 1}. *${label}* — ${span.availableCount}/${span.totalCount} ${unit} ${missingClause}`
    );
  });

  lines.push("");
  lines.push("Add or update your dates here:");
  lines.push(eventUrl);

  return lines.join("\n");
}

/**
 * Build a friendly WhatsApp invite message for newly created events.
 */
export function buildWhatsAppInvite(params: {
  title: string;
  description?: string | null;
  eventUrl: string;
}): string {
  const { title, description, eventUrl } = params;
  const lines = [`*${title.trim()}*`];
  if (description && description.trim().length > 0) {
    lines.push(description.trim());
  }
  lines.push("");
  lines.push("Mark the dates you're available (takes 10 seconds, no login):");
  lines.push(eventUrl);
  return lines.join("\n");
}
