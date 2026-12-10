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

export const OPERATION_KINDS = ["maintenance", "fleet", "reservations", "rentals", "payments", "penalties", "audit", "invoices"] as const;
export const operationListSchema = z.object({
  kind: z.enum(OPERATION_KINDS), search: z.string().trim().max(100).default(""),
  status: z.string().max(40).default(""), page: z.number().int().min(1).max(100_000).default(1),
  sort: z.enum(["reference", "date", "status", "amount"]).default("date"),
  direction: z.enum(["asc", "desc"]).default("desc"),
});
export const requiredReasonSchema = z.string().trim().min(1, "A reason is required").max(2000);
const maintenanceText = z.string().max(2000);
export const maintenanceChangesSchema = z.object({
  title: maintenanceText.trim().min(1, "Title is required").optional(),
  description: maintenanceText.nullable().optional(), service_provider: maintenanceText.nullable().optional(),
  scheduled_date: z.iso.date().optional(),
  started_at: z.iso.datetime({ offset: true }).nullable().optional(),
  completed_at: z.iso.datetime({ offset: true }).optional(), cost: moneySchema.optional(),
  odometer_km: z.number().int().nonnegative().nullable().optional(), notes: maintenanceText.nullable().optional(),
}).strict().refine(value => Object.keys(value).length > 0, "Change at least one maintenance detail");
export const maintenanceCorrectionSchema = z.object({ id: z.uuid(), reason: requiredReasonSchema, changes: maintenanceChangesSchema }).strict();
export const maintenanceCompletionSchema = z.object({ id: z.uuid(), cost: moneySchema, notes: maintenanceText });
export const operationDecisionSchema = z.object({
  id: z.uuid(), action: z.enum(["approve", "reject", "cancel", "availability", "void", "waive"]),
  reason: requiredReasonSchema, status: z.enum(["available", "unavailable", "retired"]).optional(),
}).refine(value => value.action !== "availability" || value.status !== undefined, "Choose an availability status");

/** Staff module list/query validators (Customers, Inspections, Users, Settings). */
const listBase = {
  search: z.string().trim().max(100).default(""), status: z.string().max(40).default(""),
  page: z.number().int().min(1).max(100_000).default(1), direction: z.enum(["asc", "desc"]).default("desc"),
};
export const CUSTOMER_VERIFICATION = ["unverified", "pending", "verified", "rejected"] as const;
export const CUSTOMER_ACCOUNT = ["active", "blacklisted", "inactive"] as const;
export const PROFILE_STATUSES = ["pending", "active", "suspended", "deactivated"] as const;
export const INSPECTION_TYPES = ["pre_rental", "post_rental"] as const;
export const customerListSchema = z.object({ ...listBase, sort: z.enum(["name", "code", "created"]).default("name") });
export const inspectionListSchema = z.object({ ...listBase, sort: z.enum(["date", "odometer"]).default("date") });
export const userListSchema = z.object({ ...listBase, sort: z.enum(["name", "email", "created", "status"]).default("created") });

/** URL-backed operational lists retain filter history without exposing a module selector. */
export const operationSearchSchema = operationListSchema.omit({ kind: true }).extend({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});
export const INSPECTION_ITEMS = ["exterior", "interior", "tires", "lights", "windshield", "engine", "accessories", "documents"] as const;
export const inspectionItemsSchema = z.array(z.object({
  item: z.enum(INSPECTION_ITEMS), condition: z.enum(["ok", "minor_issue", "damaged"]),
  remarks: z.string().max(1000).optional(),
})).length(8).refine(items => new Set(items.map(item => item.item)).size === 8, "Complete eight distinct inspection items");
export const fuelLevelSchema = z.enum(["empty", "quarter", "half", "three_quarter", "full"]);
export const pickupInputSchema = z.object({ reservation: z.uuid(), odometer: z.number().int().nonnegative(), fuel: fuelLevelSchema,
  checklist: z.object({ customer_acknowledged: z.literal(true), items: inspectionItemsSchema }) });
export const returnInputSchema = z.object({ rental: z.uuid(), odometer: z.number().int().nonnegative(), fuel: fuelLevelSchema,
  returnedAt: z.iso.datetime({ offset: true }), checklist: z.object({ items: inspectionItemsSchema, notes: z.string().max(2000).optional() }),
  damage: z.array(z.object({ description: z.string().trim().min(1).max(2000), severity: z.enum(["minor", "moderate", "major"]), assessed_cost: moneySchema.optional() })).max(20) });
export const paymentInputSchema = z.object({ invoice: z.uuid(), amount: moneySchema.refine(value => value > 0, "Enter a positive amount"),
  method: z.enum(["cash", "bank_transfer", "e_wallet", "card_terminal", "other"]), reference: z.string().trim().max(200).default(""), paidAt: z.iso.datetime({ offset: true }) }).refine(value => value.method === "cash" || value.reference.length > 0, { message: "A reference is required for non-cash payments", path: ["reference"] });
