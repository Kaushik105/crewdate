"use client";

import * as React from "react";
import { Check, PartyPopper, UserMinus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@/components/ui/modal";
import {
  expandDateRange,
  formatDateRange,
  formatShortDate,
} from "@/lib/dates";
import type { OverlapSpan } from "@/lib/overlap";
import type { SanitizedParticipant } from "@/lib/types";

function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(true);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    setIsMobile(mq.matches);
    const handler = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isMobile;
}

function SpanDetailBody({
  span,
  rank,
  participants,
}: {
  span: OverlapSpan;
  rank: number;
  participants: SanitizedParticipant[];
}) {
  const nameById = new Map(participants.map((p) => [p.id, p]));
  const inList = span.availableIds
    .map((id) => nameById.get(id))
    .filter((p): p is SanitizedParticipant => Boolean(p))
    .sort((a, b) => a.name.localeCompare(b.name));
  const missingList = span.missingIds
    .map((id) => nameById.get(id))
    .filter((p): p is SanitizedParticipant => Boolean(p))
    .sort((a, b) => a.name.localeCompare(b.name));

  const pct =
    span.totalCount > 0
      ? Math.round((span.availableCount / span.totalCount) * 100)
      : 0;
  const dates = expandDateRange(span.startDate, span.endDate);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-ink bg-surface p-3.5 shadow-[3px_3px_0px_0px_#111111]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Badge variant={rank === 1 ? "yellow" : rank === 2 ? "mint" : "lavender"}>
            #{rank} {rank === 1 ? "Top pick" : "Option"}
          </Badge>
          <span className="font-display text-sm font-bold text-ink">
            {span.availableCount}/{span.totalCount}{" "}
            {span.totalCount === 1 ? "player" : "players"} ({pct}%)
          </span>
        </div>
        <div className="h-4 w-full overflow-hidden rounded-md border-2 border-ink bg-brutal-cream">
          <div
            className="h-full border-r-2 border-ink bg-brutal-mint transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {dates.slice(0, 14).map((d) => (
            <span
              key={d}
              className="rounded-md border border-ink bg-brutal-cream px-2 py-0.5 text-xs font-bold text-ink"
            >
              {formatShortDate(d, { withWeekday: true })}
            </span>
          ))}
          {dates.length > 14 && (
            <span className="rounded-md border border-ink bg-brutal-cream px-2 py-0.5 text-xs font-bold text-ink-muted">
              +{dates.length - 14} more days
            </span>
          )}
        </div>
      </div>

      <div>
        <h4 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wide text-ink">
          <Check className="h-4 w-4 text-ink" strokeWidth={3} />
          Who&apos;s In ({inList.length})
        </h4>
        <div className="flex flex-wrap gap-2">
          {inList.map((person) => (
            <Badge key={person.id} variant="mint" className="py-1.5 px-3 text-sm">
              {person.name}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wide text-ink">
          <UserMinus className="h-4 w-4 text-ink" strokeWidth={2.75} />
          Who&apos;s Missing ({missingList.length})
        </h4>
        {missingList.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border-2 border-ink bg-brutal-mint/35 px-3 py-2.5 text-sm font-bold text-ink">
            <PartyPopper className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            Everyone&apos;s in for this date span!
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {missingList.map((person) => (
              <Badge
                key={person.id}
                variant="coral"
                className="py-1.5 px-3 text-sm"
              >
                {person.name}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SpanDetailDrawer({
  span,
  rank,
  participants,
  open,
  onOpenChange,
}: {
  span: OverlapSpan | null;
  rank: number;
  participants: SanitizedParticipant[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();

  if (!span) return null;

  const heading = formatDateRange(span.startDate, span.endDate);
  const subheading = `${span.dayCount} ${span.dayCount === 1 ? "day" : "days"}${
    span.includesWeekend ? " · Includes weekend" : " · Weekdays"
  }`;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerTitle>{heading}</DrawerTitle>
          <DrawerDescription className="mb-4">{subheading}</DrawerDescription>
          <SpanDetailBody span={span} rank={rank} participants={participants} />
          <DrawerClose asChild>
            <Button variant="secondary" className="mt-5 w-full">
              Close
            </Button>
          </DrawerClose>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-lg">
        <ModalTitle>{heading}</ModalTitle>
        <ModalDescription className="mb-4">{subheading}</ModalDescription>
        <SpanDetailBody span={span} rank={rank} participants={participants} />
      </ModalContent>
    </Modal>
  );
}
