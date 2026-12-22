"use client";

import { CalendarSearch, ChevronRight, Sparkles, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateRange } from "@/lib/dates";
import type { OverlapSpan } from "@/lib/overlap";
import { cn } from "@/lib/utils";

const RANK_STYLES = [
  {
    accent: "yellow" as const,
    label: "#1 BEST",
    barFill: "bg-ink",
  },
  {
    accent: "mint" as const,
    label: "#2",
    barFill: "bg-ink",
  },
  {
    accent: "lavender" as const,
    label: "#3",
    barFill: "bg-ink",
  },
];

export function TopDatesGrid({
  spans,
  totalParticipants,
  onSelectSpan,
}: {
  spans: OverlapSpan[];
  totalParticipants: number;
  onSelectSpan: (span: OverlapSpan, rank: number) => void;
}) {
  if (totalParticipants === 0) {
    return (
      <Card accent="cream" className="p-6 text-center">
        <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-ink bg-brutal-yellow shadow-[3px_3px_0px_0px_#111111]">
          <CalendarSearch className="h-6 w-6 text-ink" strokeWidth={2.5} />
        </span>
        <h3 className="font-display text-lg font-bold text-ink">
          No dates locked in yet
        </h3>
        <p className="mt-1 text-sm font-medium text-ink-muted">
          Be the first to drop your dates above and kick off the plan!
        </p>
      </Card>
    );
  }

  const topSpans = spans.slice(0, 3);
  const maxOverlap = topSpans[0]?.availableCount ?? 0;
  const zeroOverlap = totalParticipants >= 2 && maxOverlap === 1;

  return (
    <section aria-labelledby="best-dates-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="best-dates-heading"
          className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-ink"
        >
          <Trophy className="h-5 w-5 text-ink" strokeWidth={2.75} />
          Best Dates
        </h2>
        <Badge variant="white">
          <Users className="h-3.5 w-3.5" strokeWidth={2.5} />
          {totalParticipants} {totalParticipants === 1 ? "person" : "people"}
        </Badge>
      </div>

      {totalParticipants === 1 && (
        <div className="rounded-xl border-2 border-ink bg-brutal-sky/35 px-3.5 py-2.5 text-sm font-bold text-ink flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.5} />
          Share this link with friends to find your real overlap!
        </div>
      )}

      {zeroOverlap && (
        <div className="rounded-xl border-2 border-ink bg-brutal-coral/30 px-3.5 py-2.5 text-sm font-bold text-ink">
          No overlap yet — everyone&apos;s on different timelines!
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5">
        {topSpans.map((span, index) => {
          const style = RANK_STYLES[index] ?? RANK_STYLES[2];
          const pct =
            span.totalCount > 0
              ? Math.round((span.availableCount / span.totalCount) * 100)
              : 0;
          const playerUnit = span.totalCount === 1 ? "player" : "players";

          return (
            <button
              key={`${span.startDate}-${span.endDate}-${index}`}
              type="button"
              onClick={() => onSelectSpan(span, index + 1)}
              className={cn(
                "w-full text-left brutal-card p-4 sm:p-5 brutal-lift brutal-press cursor-pointer focus-visible:outline-offset-4",
                style.accent === "yellow" && "bg-brutal-yellow",
                style.accent === "mint" && "bg-brutal-mint",
                style.accent === "lavender" && "bg-brutal-lavender"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="ink">{style.label}</Badge>
                  {span.includesWeekend && (
                    <Badge variant="white">Weekend</Badge>
                  )}
                  {span.dayCount > 1 && (
                    <Badge variant="white">{span.dayCount} days</Badge>
                  )}
                </div>
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-ink">
                  {span.availableCount}/{span.totalCount} {playerUnit}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="font-display text-2xl sm:text-[1.7rem] font-bold leading-tight tracking-tight text-ink">
                  {formatDateRange(span.startDate, span.endDate)}
                </p>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface">
                  <ChevronRight className="h-5 w-5 text-ink" strokeWidth={2.75} />
                </span>
              </div>

              <div className="mt-3 h-3.5 w-full overflow-hidden rounded-md border-2 border-ink bg-surface">
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    style.barFill
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-xs font-bold text-ink/85">
                <span>
                  {span.missingIds.length === 0
                    ? "Everyone's in!"
                    : `${span.missingIds.length} missing`}
                </span>
                <span>Tap to see who&apos;s in →</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
