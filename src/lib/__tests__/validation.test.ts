import { describe, expect, test } from "bun:test";
import {
  createAvailabilitySchema,
  createEventSchema,
  pinSchema,
  validateDateRangeBounds,
} from "@/lib/validation";

describe("validation schemas", () => {
  test("validates event creation payload", () => {
    const ok = createEventSchema.safeParse({
      title: "  Winter Break Match  ",
      description: "  Drop your dates  ",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.title).toBe("Winter Break Match");
      expect(ok.data.description).toBe("Drop your dates");
    }

    expect(createEventSchema.safeParse({ title: "A" }).success).toBe(false);
    expect(
      createEventSchema.safeParse({ title: "Valid", description: "x".repeat(141) })
        .success
    ).toBe(false);
  });

  test("validates 4-digit PIN format", () => {
    expect(pinSchema.safeParse("1234").success).toBe(true);
    expect(pinSchema.safeParse("0000").success).toBe(true);
    expect(pinSchema.safeParse("123").success).toBe(false);
    expect(pinSchema.safeParse("12345").success).toBe(false);
    expect(pinSchema.safeParse("12ab").success).toBe(false);
  });

  test("enforces date range bounds accurately", () => {
    const now = new Date(Date.UTC(2026, 11, 22, 12, 0, 0));

    expect(
      validateDateRangeBounds("2026-12-21", "2026-12-25", now).valid
    ).toBe(true); // yesterday buffer allowed
    expect(
      validateDateRangeBounds("2026-12-20", "2026-12-25", now).valid
    ).toBe(false); // too far in past
    expect(
      validateDateRangeBounds("2026-12-28", "2026-12-27", now).valid
    ).toBe(false); // reversed range
    expect(
      validateDateRangeBounds("2026-12-22", "2027-03-21", now).valid
    ).toBe(true); // exactly 90 days inclusive
    expect(
      validateDateRangeBounds("2026-12-22", "2027-03-22", now).valid
    ).toBe(false); // 91 days exceeds max
  });

  test("normalizes optional empty or omitted PIN to undefined", () => {
    const emptyRes = createAvailabilitySchema.safeParse({
      name: "Rahul",
      startDate: "2026-12-24",
      endDate: "2026-12-28",
      pin: "",
    });
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success) {
      expect(emptyRes.data.pin).toBeUndefined();
    }

    const omittedRes = createAvailabilitySchema.safeParse({
      name: "Amit",
      startDate: "2026-12-24",
      endDate: "2026-12-28",
    });
    expect(omittedRes.success).toBe(true);
    if (omittedRes.success) {
      expect(omittedRes.data.pin).toBeUndefined();
    }
  });
});
