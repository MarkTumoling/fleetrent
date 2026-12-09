import type { Json } from "@/integrations/supabase/types";
import type { AppRole } from "./permissions";
import type { OPERATION_KINDS } from "./schemas";

export type OperationKind = (typeof OPERATION_KINDS)[number];
export interface OperationRow {
  id: string; reference: string; title: string; status: string;
  date: string | null; amount: number | null; before?: Json; after?: Json;
}
export const OPERATION_PAGE_SIZE = 20;
export const OPERATION_CONFIG: Record<OperationKind, {
  title: string; roles: AppRole[]; statuses: string[]; amount: string;
}> = {
  maintenance: { title: "Maintenance", roles: ["fleet_manager", "mechanic", "administrator"], statuses: ["requested", "approved", "in_progress", "completed", "cancelled"], amount: "Cost" },
  fleet: { title: "Fleet", roles: ["fleet_manager", "administrator"], statuses: ["available", "reserved", "rented", "maintenance", "unavailable", "retired"], amount: "Daily rate" },
  reservations: { title: "Reservations", roles: ["rental_officer", "administrator"], statuses: ["pending", "approved", "rejected", "cancelled", "expired", "converted", "no_show"], amount: "Estimated total" },
  rentals: { title: "Rentals", roles: ["rental_officer", "administrator"], statuses: ["active", "overdue", "returned", "completed"], amount: "Amount" },
  payments: { title: "Payments", roles: ["finance_officer", "administrator"], statuses: ["recorded", "voided"], amount: "Amount" },
  penalties: { title: "Penalties", roles: ["finance_officer", "administrator"], statuses: ["assessed", "billed", "waived"], amount: "Amount" },
  invoices: { title: "Invoices", roles: ["finance_officer", "administrator"], statuses: ["draft", "issued", "partially_paid", "paid", "void"], amount: "Balance due" },
  audit: { title: "Audit Log", roles: ["administrator"], statuses: ["INSERT", "UPDATE", "DELETE", "LOGIN"], amount: "Amount" },
};

/** Manila has a fixed UTC+8 offset; retain milliseconds when editing timestamps. */
export function toManilaInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 23);
}
export function fromManilaInput(value: string) {
  if (!value) return null;
  const date = new Date(`${value}+08:00`);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid Manila date and time");
  return date.toISOString();
}