import {
  dayIndexToDateString,
  isWeekend,
  parseDateToDayIndex,
} from "@/lib/dates";

export interface ParticipantRange {
  id: string;
  name: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
}

export interface OverlapSpan {
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  dayCount: number; // inclusive count of days in span
  availableIds: string[]; // sorted participant IDs
  missingIds: string[]; // sorted participant IDs not in availableIds
  availableCount: number;
  totalCount: number;
  includesWeekend: boolean;
}

interface RawSpan {
  startDay: number;
  endDay: number;
  key: string;
  availableIds: string[];
}

/**
 * Compute ranked overlap spans by grouping ONLY consecutive calendar days
 * with the EXACT SAME set of available participants.
 */
export function computeOverlapSpans(
  participants: ParticipantRange[]
): OverlapSpan[] {
  if (participants.length === 0) return [];

  const allIds = participants.map((p) => p.id).sort();
  const totalCount = allIds.length;
  const dayMap = new Map<number, string[]>();

  for (const participant of participants) {
    const startDay = parseDateToDayIndex(participant.startDate);
    const endDay = parseDateToDayIndex(participant.endDate);
    for (let day = startDay; day <= endDay; day++) {
      let bucket = dayMap.get(day);
      if (!bucket) {
        bucket = [];
        dayMap.set(day, bucket);
      }
      bucket.push(participant.id);
    }
  }

  const sortedDays = Array.from(dayMap.keys()).sort((a, b) => a - b);
  const merged: RawSpan[] = [];

  for (const day of sortedDays) {
    const availableIds = (dayMap.get(day) ?? []).slice().sort();
    const key = availableIds.join(",");
    const prev = merged[merged.length - 1];

    if (prev && day === prev.endDay + 1 && key === prev.key) {
      prev.endDay = day;
    } else {
      merged.push({
        startDay: day,
        endDay: day,
        key,
        availableIds,
      });
    }
  }

  const spans: OverlapSpan[] = merged.map((span) => {
    const availableSet = new Set(span.availableIds);
    const missingIds = allIds.filter((id) => !availableSet.has(id));
    let includesWeekend = false;
    for (let day = span.startDay; day <= span.endDay; day++) {
      if (isWeekend(dayIndexToDateString(day))) {
        includesWeekend = true;
        break;
      }
    }

    return {
      startDate: dayIndexToDateString(span.startDay),
      endDate: dayIndexToDateString(span.endDay),
      dayCount: span.endDay - span.startDay + 1,
      availableIds: span.availableIds,
      missingIds,
      availableCount: span.availableIds.length,
      totalCount,
      includesWeekend,
    };
  });

  // Deterministic tie-breaking:
  // 1. Most players available
  // 2. Includes weekend (Sat/Sun)
  // 3. Longer continuous span
  // 4. Earliest start date
  spans.sort((a, b) => {
    if (b.availableCount !== a.availableCount) {
      return b.availableCount - a.availableCount;
    }
    if (Number(b.includesWeekend) !== Number(a.includesWeekend)) {
      return Number(b.includesWeekend) - Number(a.includesWeekend);
    }
    if (b.dayCount !== a.dayCount) {
      return b.dayCount - a.dayCount;
    }
    return a.startDate.localeCompare(b.startDate);
  });

  return spans;
}
