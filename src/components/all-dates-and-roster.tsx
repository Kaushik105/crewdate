"use client";

import * as React from "react";
import {
  ChevronDown,
  KeyRound,
  Lock,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCompressedRanges, formatDateRange } from "@/lib/dates";
import type { OverlapSpan } from "@/lib/overlap";
import type { SanitizedParticipant } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AllDatesAndRoster({
  spans,
  participants,
  isHost,
  myParticipantId,
  deletingId,
  onSelectSpan,
  onDeleteParticipant,
  onUnlockParticipant,
}: {
  spans: OverlapSpan[];
  participants: SanitizedParticipant[];
  isHost: boolean;
  myParticipantId: string | null;
  deletingId: string | null;
  onSelectSpan: (span: OverlapSpan, rank: number) => void;
  onDeleteParticipant: (participant: SanitizedParticipant) => void;
  onUnlockParticipant: (participant: SanitizedParticipant) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);

  if (participants.length === 0) return null;

  const extraSpans = spans.slice(3);

  return (
    <section className="space-y-3">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full brutal-card-sm bg-surface px-4 py-3.5 flex items-center justify-between gap-3 brutal-press cursor-pointer hover:bg-brutal-cream"
      >
        <span className="flex items-center gap-2 font-display text-base font-bold text-ink">
          <Users className="h-4 w-4 text-ink" strokeWidth={2.75} />
          All Dates &amp; Everyone&apos;s Ranges ({participants.length})
        </span>
        <ChevronDown
          className={cn(
            "h-5 w-5 shrink-0 text-ink transition-transform duration-200",
            expanded && "rotate-180"
          )}
          strokeWidth={2.75}
        />
      </button>

      {expanded && (
        <div className="space-y-4">
          {extraSpans.length > 0 && (
            <Card className="p-4">
              <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">
                More Date Options (#4 – #{spans.length})
              </h3>
              <div className="space-y-2">
                {extraSpans.map((span, idx) => {
                  const rank = idx + 4;
                  return (
                    <button
                      key={`${span.startDate}-${span.endDate}-${rank}`}
                      type="button"
                      onClick={() => onSelectSpan(span, rank)}
                      className="w-full flex items-center justify-between gap-2 rounded-lg border-2 border-ink bg-canvas px-3 py-2.5 text-left hover:bg-brutal-cream brutal-press cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs font-bold text-ink-muted">
                            #{rank}
                          </span>
                          <span className="font-display text-sm font-bold text-ink truncate">
                            {formatDateRange(span.startDate, span.endDate)}
                          </span>
                        </div>
                      </div>
                      <Badge variant="white">
                        {span.availableCount}/{span.totalCount}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          <Card className="p-4">
            <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">
              Everyone&apos;s Ranges
            </h3>
            <ul className="divide-y-2 divide-ink/15">
              {participants.map((person) => {
                const isMe = person.id === myParticipantId;
                const canDelete = isHost || isMe;

                return (
                  <li
                    key={person.id}
                    className="flex items-center justify-between gap-2 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-base font-bold text-ink truncate">
                          {person.name}
                        </span>
                        {isMe && <Badge variant="mint">You</Badge>}
                        {person.hasPin && (
                          <span
                            title="PIN-protected for cross-device edits"
                            className="inline-flex items-center gap-0.5 rounded border border-ink bg-brutal-cream px-1.5 py-0.5 text-[10px] font-bold text-ink"
                          >
                            <Lock className="h-2.5 w-2.5" strokeWidth={2.75} />
                            PIN
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-ink-muted break-words">
                        {formatCompressedRanges(person.dates)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isMe && person.hasPin && (
                        <Button
                          variant="secondary"
                          size="icon"
                          aria-label={`Unlock ${person.name} with PIN`}
                          onClick={() => onUnlockParticipant(person)}
                          className="h-10 w-10"
                        >
                          <KeyRound className="h-4 w-4" strokeWidth={2.5} />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="coral"
                          size="icon"
                          aria-label={`Delete ${person.name}`}
                          disabled={deletingId === person.id}
                          onClick={() => onDeleteParticipant(person)}
                          className="h-10 w-10"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={2.5} />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </section>
  );
}
