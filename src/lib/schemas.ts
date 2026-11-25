import { z } from "zod";

export const emailSchema = z.string().trim().min(1, "Email is required").max(255).email("Enter a valid email");

/** PH mobile: 09XXXXXXXXX or +639XXXXXXXXX (spaces/dashes allowed). Normalised to +639XXXXXXXXX. */
export const phPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+639|09)\d{9}$/.test(v), "Enter a valid PH mobile number (e.g. 0917 123 4567)")
  .transform((v) => (v.startsWith("09") ? `+63${v.slice(1)}` : v));

/** LTO plates: ABC 1234 / ABC 123 (old), motorcycle 123 ABC / AB 12345. Normalised to uppercase with one space. */
export const plateNumberSchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase().replace(/[\s-]+/g, " "))
  .refine(
    (v) => /^[A-Z]{3} ?\d{3,4}$/.test(v) || /^\d{3} ?[A-Z]{3}$/.test(v) || /^[A-Z]{2} ?\d{4,5}$/.test(v),
    "Enter a valid plate number (e.g. ABC 1234)",
  );

/** Money in PHP: non-negative, at most 2 decimals, below 100M. */
export const moneySchema = z.coerce
  .number({ message: "Enter an amount" })
  .nonnegative("Amount cannot be negative")
  .max(99_999_999.99, "Amount is too large")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "At most 2 decimal places");

export const dateRangeSchema = z
  .object({ start: z.coerce.date({ message: "Start date is required" }), end: z.coerce.date({ message: "End date is required" }) })
  .refine((r) => r.end.getTime() > r.start.getTime(), { message: "End must be after start", path: ["end"] });
