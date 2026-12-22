import { describe, expect, test } from "bun:test";
import { expandRange } from "@/lib/dates";
import { computeOverlapSpans } from "@/lib/overlap";

describe("computeOverlapSpans", () => {
  test("returns empty array when there are no participants", () => {
    expect(computeOverlapSpans([])).toEqual([]);
  });

  test("handles single participant and single discrete date", () => {
    const spans = computeOverlapSpans([
      { id: "p1", name: "Rahul", dates: ["2026-12-28"] },
    ]);
    expect(spans).toHaveLength(1);
    expect(spans[0]).toEqual({
      startDate: "2026-12-28",
      endDate: "2026-12-28",
      dayCount: 1,
      availableIds: ["p1"],
      missingIds: [],
      availableCount: 1,
      totalCount: 1,
      includesWeekend: false,
    });
  });

  test("computes peaks accurately for mixed discrete + multi-range inputs", () => {
    // Friend A: 21-23, 26, 29-31
    // Friend B: 22-26, 30-31
    // Peaks (both available): 22-23 (Tue-Wed), 26 (Sat - weekend!), 30-31 (Wed-Thu)
    const spans = computeOverlapSpans([
      {
        id: "a",
        name: "Friend A",
        dates: [
          ...expandRange("2026-12-21", "2026-12-23"),
          "2026-12-26",
          ...expandRange("2026-12-29", "2026-12-31"),
        ],
      },
      {
        id: "b",
        name: "Friend B",
        dates: [
          ...expandRange("2026-12-22", "2026-12-26"),
          ...expandRange("2026-12-30", "2026-12-31"),
        ],
      },
    ]);

    const peaks = spans.filter((s) => s.availableCount === 2);
    expect(peaks.map((s) => [s.startDate, s.endDate])).toEqual([
      ["2026-12-26", "2026-12-26"], // weekend wins tie!
      ["2026-12-22", "2026-12-23"], // 2-day earlier wins next
      ["2026-12-30", "2026-12-31"], // 2-day later
    ]);
    expect(peaks[0].includesWeekend).toBe(true);
    expect(peaks[0].missingIds).toEqual([]);
  });

  test("merges consecutive days across Dec 31 -> Jan 1 with identical sets", () => {
    const dec30Jan2 = expandRange("2026-12-30", "2027-01-02");
    const spans = computeOverlapSpans([
      { id: "a", name: "Amit", dates: dec30Jan2 },
      { id: "b", name: "Bina", dates: dec30Jan2 },
    ]);
    expect(spans).toHaveLength(1);
    expect(spans[0].startDate).toBe("2026-12-30");
    expect(spans[0].endDate).toBe("2027-01-02");
    expect(spans[0].dayCount).toBe(4);
    expect(spans[0].availableCount).toBe(2);
    expect(spans[0].missingIds).toEqual([]);
    expect(spans[0].includesWeekend).toBe(true);
  });

  test("does NOT merge adjacent days with same count but DIFFERENT participants", () => {
    const spans = computeOverlapSpans([
      { id: "amit", name: "Amit", dates: ["2026-12-22", "2026-12-23"] },
      { id: "bina", name: "Bina", dates: ["2026-12-22"] },
      { id: "dev", name: "Dev", dates: ["2026-12-23"] },
    ]);

    expect(spans).toHaveLength(2);
    expect(spans[0].startDate).toBe("2026-12-22");
    expect(spans[0].endDate).toBe("2026-12-22");
    expect(spans[0].availableIds).toEqual(["amit", "bina"]);
    expect(spans[0].missingIds).toEqual(["dev"]);

    expect(spans[1].startDate).toBe("2026-12-23");
    expect(spans[1].endDate).toBe("2026-12-23");
    expect(spans[1].availableIds).toEqual(["amit", "dev"]);
    expect(spans[1].missingIds).toEqual(["bina"]);
  });

  test("deduplicates duplicate dates inside a single participant defensively", () => {
    const spans = computeOverlapSpans([
      {
        id: "p1",
        name: "Rahul",
        dates: ["2026-12-25", "2026-12-25", "2026-12-26"],
      },
    ]);
    expect(spans).toHaveLength(1);
    expect(spans[0].availableIds).toEqual(["p1"]);
    expect(spans[0].availableCount).toBe(1);
    expect(spans[0].dayCount).toBe(2);
  });
});
