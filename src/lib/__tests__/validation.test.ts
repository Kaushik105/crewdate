import { describe, expect, test } from "bun:test";
import {
  createAvailabilitySchema,
  createEventSchema,
  pinSchema,
  updateAvailabilitySchema,
  validateDatesBounds,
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

  test("enforces dates array bounds accurately", () => {
    const now = new Date(Date.UTC(2026, 11, 22, 12, 0, 0));

    expect(
      validateDatesBounds(["2026-12-21", "2026-12-25"], now).valid
    ).toBe(true); // yesterday buffer allowed
    expect(
      validateDatesBounds(["2026-12-20", "2026-12-25"], now).valid
    ).toBe(false); // too far in past
    expect(validateDatesBounds([], now).valid).toBe(false);

    const ninety = Array.from({ length: 90 }, (_, i) => {
      const dt = new Date(Date.UTC(2026, 11, 22 + i));
      return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
        2,
        "0"
      )}-${String(dt.getUTCDate()).padStart(2, "0")}`;
    });
    expect(validateDatesBounds(ninety, now).valid).toBe(true);

    const ninetyOne = [...ninety, "2027-03-22"];
    expect(validateDatesBounds(ninetyOne, now).valid).toBe(false);
  });

  test("deduplicates, sorts dates, and handles empty or omitted PIN", () => {
    const emptyRes = createAvailabilitySchema.safeParse({
      name: "Rahul",
      dates: ["2026-12-30", "2026-12-26", "2026-12-30"],
      pin: "",
    });
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success) {
      expect(emptyRes.data.pin).toBeUndefined();
      expect(emptyRes.data.dates).toEqual(["2026-12-26", "2026-12-30"]);
    }

    const omittedRes = createAvailabilitySchema.safeParse({
      name: "Amit",
      dates: ["2026-12-28"],
    });
    expect(omittedRes.success).toBe(true);
    if (omittedRes.success) {
      expect(omittedRes.data.pin).toBeUndefined();
      expect(omittedRes.data.dates).toEqual(["2026-12-28"]);
    }

    expect(
      createAvailabilitySchema.safeParse({ name: "Empty", dates: [] }).success
    ).toBe(false);

    expect(
      updateAvailabilitySchema.safeParse({
        dates: ["2026-12-29", "2026-12-25"],
      }).success
    ).toBe(true);
  });
});
