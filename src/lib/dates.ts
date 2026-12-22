const MS_PER_DAY = 86_400_000;

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const SHORT_WEEKDAYS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

const YMD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface CompressedDateRange {
  start: string; // "YYYY-MM-DD"
  end: string; // "YYYY-MM-DD"
}

/**
 * Validate that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 * Rejects impossible dates like "2026-02-30" or "2026-13-01".
 */
export function isValidYMD(dateStr: string): boolean {
  const match = YMD_REGEX.exec(dateStr);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Parse "YYYY-MM-DD" to an integer day number (days since Unix epoch) using UTC.
 */
export function parseDateToDayIndex(dateStr: string): number {
  const match = YMD_REGEX.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid date string: "${dateStr}"`);
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

/**
 * Convert an integer day index back to a pure "YYYY-MM-DD" string using UTC.
 */
export function dayIndexToDateString(dayIndex: number): string {
  const dt = new Date(dayIndex * MS_PER_DAY);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Return true if the YYYY-MM-DD date falls on Saturday (6) or Sunday (0).
 */
export function isWeekend(dateStr: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6;
}

/**
 * Return inclusive count of calendar days from startDate to endDate.
 */
export function inclusiveDayCount(startDate: string, endDate: string): number {
  return parseDateToDayIndex(endDate) - parseDateToDayIndex(startDate) + 1;
}

/**
 * Add an integer offset of days to a YYYY-MM-DD string.
 */
export function addDays(dateStr: string, offset: number): string {
  return dayIndexToDateString(parseDateToDayIndex(dateStr) + offset);
}

/**
 * Deduplicate and sort an array of YYYY-MM-DD strings ascending.
 */
export function normalizeDates(dates: string[]): string[] {
  return Array.from(new Set(dates)).sort();
}

/**
 * Return inclusive YYYY-MM-DD array from min(a, b) to max(a, b).
 * Handles reversed order gracefully.
 */
export function expandRange(a: string, b: string): string[] {
  const dayA = parseDateToDayIndex(a);
  const dayB = parseDateToDayIndex(b);
  const start = Math.min(dayA, dayB);
  const end = Math.max(dayA, dayB);
  const out: string[] = [];
  for (let day = start; day <= end; day++) {
    out.push(dayIndexToDateString(day));
  }
  return out;
}

/**
 * Merge consecutive calendar days into contiguous { start, end } spans.
 * Example: ["2026-12-21","2026-12-22","2026-12-23","2026-12-26"]
 *       -> [{ start: "2026-12-21", end: "2026-12-23" }, { start: "2026-12-26", end: "2026-12-26" }]
 */
export function compressDatesToRanges(dates: string[]): CompressedDateRange[] {
  const sorted = normalizeDates(dates);
  if (sorted.length === 0) return [];

  const groups: Array<{ startDay: number; endDay: number }> = [];
  for (const dateStr of sorted) {
    const day = parseDateToDayIndex(dateStr);
    const prev = groups[groups.length - 1];
    if (prev && day === prev.endDay + 1) {
      prev.endDay = day;
    } else {
      groups.push({ startDay: day, endDay: day });
    }
  }

  return groups.map((g) => ({
    start: dayIndexToDateString(g.startDay),
    end: dayIndexToDateString(g.endDay),
  }));
}

/**
 * Format a compact span label for chips, status bars, and roster rows:
 * - Single day: "Dec 26"
 * - Same month: "Dec 21–23"
 * - Cross month: "Dec 30 – Jan 2"
 */
export function formatCompactRange(start: string, end: string): string {
  if (start === end) {
    return formatShortDate(start);
  }
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  if (sy === ey && sm === em) {
    return `${SHORT_MONTHS[sm - 1]} ${sd}–${ed}`;
  }
  return `${SHORT_MONTHS[sm - 1]} ${sd} – ${SHORT_MONTHS[em - 1]} ${ed}`;
}

/**
 * Format a participant's dates as compact compressed ranges:
 * e.g. "Dec 21–23, Dec 26, Dec 29–31" (or truncated with "+N more").
 */
export function formatCompressedRanges(
  dates: string[],
  maxGroups?: number
): string {
  const ranges = compressDatesToRanges(dates);
  if (ranges.length === 0) return "";
  const formatted = ranges.map((r) => formatCompactRange(r.start, r.end));
  if (maxGroups !== undefined && maxGroups > 0 && formatted.length > maxGroups) {
    const visible = formatted.slice(0, maxGroups).join(", ");
    const remaining = formatted.length - maxGroups;
    return `${visible} +${remaining} more`;
  }
  return formatted.join(", ");
}

/**
 * Convert a react-day-picker local Date object to a pure "YYYY-MM-DD" string
 * using LOCAL year/month/day (never .toISOString()).
 */
export function localDateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Convert a pure "YYYY-MM-DD" string to a local Date at midnight (for react-day-picker).
 */
export function ymdToLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Get today's date in YYYY-MM-DD format (UTC on server, local when desired).
 */
export function getTodayUTCYMD(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayLocalYMD(now: Date = new Date()): string {
  return localDateToYMD(now);
}

/**
 * Format a single date as "Dec 27" or "Sun, Dec 28".
 */
export function formatShortDate(
  dateStr: string,
  options: { withWeekday?: boolean } = {}
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const label = `${SHORT_MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
  if (options.withWeekday) {
    return `${SHORT_WEEKDAYS[dt.getUTCDay()]}, ${label}`;
  }
  return label;
}

/**
 * Format a span cleanly:
 * - Single day: "Sun, Dec 28"
 * - Multi-day:  "Dec 27 – Dec 29" (or "Dec 30 – Jan 2")
 */
export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatShortDate(startDate, { withWeekday: true });
  }
  return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
}

/**
 * Expand a start..end inclusive range into pure YYYY-MM-DD strings.
 */
export function expandDateRange(startDate: string, endDate: string): string[] {
  return expandRange(startDate, endDate);
}
