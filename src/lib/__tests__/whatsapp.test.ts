import { describe, expect, test } from "bun:test";
import { buildWhatsAppInvite, buildWhatsAppSummary } from "@/lib/whatsapp";

describe("whatsapp message formatter", () => {
  const participants = [
    { id: "1", name: "Rahul" },
    { id: "2", name: "Amit" },
    { id: "3", name: "Riya" },
    { id: "4", name: "Dev" },
    { id: "5", name: "Sara" },
  ];

  test("formats Top 3 spans with Everyone's in and truncated missing names", () => {
    const text = buildWhatsAppSummary({
      title: "Winter Break Match",
      eventUrl: "https://crewdate.app/e/abc1234567",
      participants,
      spans: [
        {
          startDate: "2026-12-27",
          endDate: "2026-12-29",
          dayCount: 3,
          availableIds: ["1", "2", "3", "4", "5"],
          missingIds: [],
          availableCount: 5,
          totalCount: 5,
          includesWeekend: true,
        },
        {
          startDate: "2026-12-26",
          endDate: "2026-12-26",
          dayCount: 1,
          availableIds: ["1", "2"],
          missingIds: ["3", "4", "5"],
          availableCount: 2,
          totalCount: 5,
          includesWeekend: true,
        },
        {
          startDate: "2026-12-24",
          endDate: "2026-12-24",
          dayCount: 1,
          availableIds: ["1"],
          missingIds: ["2", "3", "4", "5"],
          availableCount: 1,
          totalCount: 5,
          includesWeekend: false,
        },
        {
          startDate: "2026-12-30",
          endDate: "2026-12-30",
          dayCount: 1,
          availableIds: ["1"],
          missingIds: ["2", "3", "4", "5"],
          availableCount: 1,
          totalCount: 5,
          includesWeekend: false,
        },
      ],
    });

    expect(text).toContain("*Winter Break Match — Best Dates*");
    expect(text).toContain("1. *Dec 27 – Dec 29* — 5/5 players (Everyone's in!)");
    expect(text).toContain("2. *Sat, Dec 26* — 2/5 players (Missing: Riya, Dev, Sara)");
    expect(text).toContain("3. *Thu, Dec 24* — 1/5 players (Missing: Amit, Riya +2 more)");
    expect(text).not.toContain("4.");
    expect(text).toContain("https://crewdate.app/e/abc1234567");
  });

  test("handles empty spans gracefully", () => {
    const text = buildWhatsAppSummary({
      title: "Turf Night",
      eventUrl: "https://crewdate.app/e/xyz",
      participants: [],
      spans: [],
    });
    expect(text).toContain("*Turf Night*");
    expect(text).toContain("No dates locked in yet");
    expect(text).toContain("https://crewdate.app/e/xyz");
  });

  test("builds invite copy with optional note", () => {
    const invite = buildWhatsAppInvite({
      title: "Winter Break Match",
      description: "Drop the dates you're available",
      eventUrl: "https://crewdate.app/e/k9x2m7pq4z",
    });
    expect(invite).toContain("*Winter Break Match*");
    expect(invite).toContain("Drop the dates you're available");
    expect(invite).toContain("https://crewdate.app/e/k9x2m7pq4z");
  });
});
