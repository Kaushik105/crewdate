import { z } from "zod";
import {
  addDays,
  getTodayUTCYMD,
  isValidYMD,
  normalizeDates,
} from "@/lib/dates";

export const MAX_PARTICIPANTS_PER_EVENT = 50;
export const MAX_SELECTED_DATES = 90;
export const MAX_FUTURE_DAYS = 365;
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MINUTES = 15;

export const slugSchema = z
  .string()
  .trim()
  .min(4)
  .max(16)
  .regex(/^[a-z0-9_-]+$/i, "Invalid event link.");

export const uuidSchema = z.string().uuid("Invalid entry identifier.");

export const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD.")
  .refine(isValidYMD, "Invalid calendar date.");

export const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "PIN must be exactly 4 digits.");

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Event name must be at least 2 characters.")
    .max(60, "Event name must be 60 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(140, "Short note must be 140 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export function validateDatesBounds(
  dates: string[],
  referenceNow: Date = new Date()
): { valid: true; normalized: string[] } | { valid: false; message: string } {
  const normalized = normalizeDates(dates);

  if (normalized.length === 0) {
    return {
      valid: false,
      message: "Select at least 1 date.",
    };
  }

  if (normalized.length > MAX_SELECTED_DATES) {
    return {
      valid: false,
      message: `You can select up to ${MAX_SELECTED_DATES} dates.`,
    };
  }

  const today = getTodayUTCYMD(referenceNow);
  const yesterday = addDays(today, -1);
  const maxDate = addDays(today, MAX_FUTURE_DAYS);

  for (const d of normalized) {
    if (d < yesterday) {
      return {
        valid: false,
        message: "Selected dates cannot be in the past.",
      };
    }
    if (d > maxDate) {
      return {
        valid: false,
        message: `Dates must be within the next ${MAX_FUTURE_DAYS} days.`,
      };
    }
  }

  return { valid: true, normalized };
}

export const datesArraySchema = z
  .array(dateStringSchema)
  .min(1, "Select at least 1 date")
  .max(MAX_SELECTED_DATES, "You can select up to 90 dates")
  .transform((arr) => normalizeDates(arr))
  .superRefine((normalized, ctx) => {
    const result = validateDatesBounds(normalized);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.message,
      });
    }
  });

export const createAvailabilitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(30, "Name must be 30 characters or fewer."),
  dates: datesArraySchema,
  pin: z
    .union([pinSchema, z.literal(""), z.null()])
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const updateAvailabilitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(30, "Name must be 30 characters or fewer.")
      .optional(),
    dates: datesArraySchema.optional(),
    pin: z.union([pinSchema, z.null()]).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.dates !== undefined ||
      data.pin !== undefined,
    { message: "Provide at least one field to update." }
  );

export const unlockPinSchema = z.object({
  pin: pinSchema,
});
