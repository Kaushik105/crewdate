import { z } from "zod";
import {
  addDays,
  getTodayUTCYMD,
  inclusiveDayCount,
  isValidYMD,
} from "@/lib/dates";

export const MAX_PARTICIPANTS_PER_EVENT = 50;
export const MAX_RANGE_DAYS = 90;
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

export function validateDateRangeBounds(
  startDate: string,
  endDate: string,
  referenceNow: Date = new Date()
): { valid: true } | { valid: false; message: string } {
  if (endDate < startDate) {
    return {
      valid: false,
      message: "End date must be on or after the start date.",
    };
  }

  const today = getTodayUTCYMD(referenceNow);
  const yesterday = addDays(today, -1);
  const maxDate = addDays(today, MAX_FUTURE_DAYS);

  if (startDate < yesterday) {
    return {
      valid: false,
      message: "Start date cannot be in the past.",
    };
  }

  if (endDate > maxDate) {
    return {
      valid: false,
      message: `Dates must be within the next ${MAX_FUTURE_DAYS} days.`,
    };
  }

  if (inclusiveDayCount(startDate, endDate) > MAX_RANGE_DAYS) {
    return {
      valid: false,
      message: `Range cannot exceed ${MAX_RANGE_DAYS} days.`,
    };
  }

  return { valid: true };
}

export const createAvailabilitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(30, "Name must be 30 characters or fewer."),
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    pin: z
      .union([pinSchema, z.literal(""), z.null()])
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .superRefine((data, ctx) => {
    const result = validateDateRangeBounds(data.startDate, data.endDate);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.message,
        path: ["endDate"],
      });
    }
  });

export const updateAvailabilitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(30, "Name must be 30 characters or fewer.")
      .optional(),
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    pin: z.union([pinSchema, z.null()]).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.startDate !== undefined ||
      data.endDate !== undefined ||
      data.pin !== undefined,
    { message: "Provide at least one field to update." }
  );

export const unlockPinSchema = z.object({
  pin: pinSchema,
});
