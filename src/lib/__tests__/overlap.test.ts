import { describe, expect, test } from "bun:test";
import { computeOverlapSpans } from "@/lib/overlap";

describe("computeOverlapSpans", () => {
  test("returns empty array when there are no participants", () => {
    expect(computeOverlapSpans([])).toEqual([]);
  });

  test("handles single participant and single-day range", () => {
    const spans = computeOverlapSpans([
      { id: "p1", name: "Rahul", startDate: "2026-12-28", endDate: "2026-12-28" },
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

  test("merges consecutive days across Dec 31 -> Jan 1 with identical sets", () => {
    const spans = computeOverlapSpans([
      { id: "a", name: "Amit", startDate: "2026-12-30", endDate: "2027-01-02" },
      { id: "b", name: "Bina", startDate: "2026-12-30", endDate: "2027-01-02" },
    ]);
    expect(spans).toHaveLength(1);
    expect(spans[0].startDate).toBe("2026-12-30");
    expect(spans[0].endDate).toBe("2027-01-02");
    expect(spans[0].dayCount).toBe(4);
    expect(spans[0].availableCount).toBe(2);
    expect(spans[0].missingIds).toEqual([]);
    expect(spans[0].includesWeekend).toBe(true); // 2027-01-02 is Saturday
  });

  test("does NOT merge adjacent days with same count but DIFFERENT participants", () => {
    // Day 1: Amit + Bina (2 players)
    // Day 2: Amit + Dev (2 players)
    // Same count (2), different sets -> MUST stay separate spans!
    const spans = computeOverlapSpans([
      { id: "amit", name: "Amit", startDate: "2026-12-22", endDate: "2026-12-23" },
      { id: "bina", name: "Bina", startDate: "2026-12-22", endDate: "2026-12-22" },
      { id: "dev", name: "Dev", startDate: "2026-12-23", endDate: "2026-12-23" },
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

  test("ranks weekend spans above equal-count weekday spans", () => {
    // 2026-12-22..24 is Tue..Thu (weekday, 3 days, 2 players)
    // 2026-12-26 is Sat (weekend, 1 day, 2 players)
    const spans = computeOverlapSpans([
      { id: "a", name: "A", startDate: "2026-12-22", endDate: "2026-12-24" },
      { id: "b", name: "B", startDate: "2026-12-22", endDate: "2026-12-24" },
      { id: "c", name: "C", startDate: "2026-12-26", endDate: "2026-12-26" },
      { id: "d", name: "D", startDate: "2026-12-26", endDate: "2026-12-26" },
    ]);

    expect(spans).toHaveLength(2);
    expect(spans[0].startDate).toBe("2026-12-26");
    expect(spans[0].includesWeekend).toBe(true);
    expect(spans[1].startDate).toBe("2026-12-22");
    expect(spans[1].includesWeekend).toBe(false);
  });

  test("breaks weekend ties by longer continuous span, then earliest date", () => {
    // Both weekday-only with 2 players:
    // Mon-Wed (Dec 28-30, 3 days) beats Thu (Dec 24, 1 day)
    // Two 1-day weekday spans tie -> earlier date wins
    const spans = computeOverlapSpans([
      { id: "a", name: "A", startDate: "2026-12-24", endDate: "2026-12-24" },
      { id: "b", name: "B", startDate: "2026-12-24", endDate: "2026-12-24" },
      { id: "c", name: "C", startDate: "2026-12-28", endDate: "2026-12-30" },
      { id: "d", name: "D", startDate: "2026-12-28", endDate: "2026-12-30" },
    ]);

    expect(spans[0].startDate).toBe("2026-12-28");
    expect(spans[0].dayCount).toBe(3);
    expect(spans[1].startDate).toBe("2026-12-24");
    expect(spans[1].dayCount).toBe(1);
  });

  test("splits range accurately when a third player joins in the middle", () => {
    const spans = computeOverlapSpans([
      { id: "p1", name: "Rahul", startDate: "2026-12-24", endDate: "2026-12-28" },
      { id: "p2", name: "Neha", startDate: "2026-12-24", endDate: "2026-12-28" },
      { id: "p3", name: "Kabir", startDate: "2026-12-26", endDate: "2026-12-27" },
    ]);

    expect(spans).toHaveLength(3);
    // Peak span: Dec 26 - Dec 27 (all 3 players)
    expect(spans[0].startDate).toBe("2026-12-26");
    expect(spans[0].endDate).toBe("2026-12-27");
    expect(spans[0].availableCount).toBe(3);
    expect(spans[0].missingIds).toEqual([]);
    // Remaining two spans: Dec 24-25 (2 players, Thu-Fri) and Dec 28 (2 players, Mon)
    expect(spans[1].startDate).toBe("2026-12-24");
    expect(spans[1].endDate).toBe("2026-12-25");
    expect(spans[1].missingIds).toEqual(["p3"]);
    expect(spans[2].startDate).toBe("2026-12-28");
    expect(spans[2].endDate).toBe("2026-12-28");
  });
});
