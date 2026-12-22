import { describe, expect, test } from "bun:test";
import {
  addDays,
  dayIndexToDateString,
  expandDateRange,
  formatDateRange,
  formatShortDate,
  inclusiveDayCount,
  isValidYMD,
  isWeekend,
  localDateToYMD,
  parseDateToDayIndex,
  ymdToLocalDate,
} from "@/lib/dates";

describe("dates utilities", () => {
  test("validates real calendar dates and rejects invalid ones", () => {
    expect(isValidYMD("2026-12-28")).toBe(true);
    expect(isValidYMD("2028-02-29")).toBe(true); // leap year
    expect(isValidYMD("2026-02-29")).toBe(false); // non-leap year
    expect(isValidYMD("2026-02-30")).toBe(false);
    expect(isValidYMD("2026-13-01")).toBe(false);
    expect(isValidYMD("2026-1-5")).toBe(false);
    expect(isValidYMD("not-a-date")).toBe(false);
  });

  test("round-trips day indices cleanly across year rollover", () => {
    const dec30 = parseDateToDayIndex("2026-12-30");
    const jan2 = parseDateToDayIndex("2027-01-02");
    expect(jan2 - dec30).toBe(3);
    expect(dayIndexToDateString(dec30)).toBe("2026-12-30");
    expect(dayIndexToDateString(dec30 + 2)).toBe("2027-01-01");
    expect(dayIndexToDateString(jan2)).toBe("2027-01-02");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  test("detects weekends accurately", () => {
    // 2026-12-26 is Saturday, 2026-12-27 is Sunday, 2026-12-28 is Monday
    expect(isWeekend("2026-12-25")).toBe(false);
    expect(isWeekend("2026-12-26")).toBe(true);
    expect(isWeekend("2026-12-27")).toBe(true);
    expect(isWeekend("2026-12-28")).toBe(false);
  });

  test("computes inclusive day count and expands ranges", () => {
    expect(inclusiveDayCount("2026-12-28", "2026-12-28")).toBe(1);
    expect(inclusiveDayCount("2026-12-30", "2027-01-02")).toBe(4);
    expect(expandDateRange("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  test("formats single dates and ranges cleanly", () => {
    expect(formatShortDate("2026-12-27")).toBe("Dec 27");
    expect(formatShortDate("2026-12-27", { withWeekday: true })).toBe(
      "Sun, Dec 27"
    );
    expect(formatDateRange("2026-12-27", "2026-12-27")).toBe("Sun, Dec 27");
    expect(formatDateRange("2026-12-30", "2027-01-02")).toBe("Dec 30 – Jan 2");
  });

  test("preserves local calendar date without UTC drift", () => {
    const dt = new Date(2026, 11, 24, 0, 15, 0);
    expect(localDateToYMD(dt)).toBe("2026-12-24");
    const back = ymdToLocalDate("2026-12-24");
    expect(back.getFullYear()).toBe(2026);
    expect(back.getMonth()).toBe(11);
    expect(back.getDate()).toBe(24);
  });
});
