import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { moneySchema } from "@/lib/schemas";
const text = z.string().max(2000);
const changes = z.object({ title: text.optional(), description: text.nullable().optional(), service_provider: text.nullable().optional(), scheduled_date: z.iso.date().optional(), started_at: z.iso.datetime({ offset: true }).nullable().optional(), completed_at: z.iso.datetime({ offset: true }).optional(), cost: moneySchema.optional(), odometer_km: z.number().int().nonnegative().nullable().optional(), notes: text.nullable().optional() }).strict();
export const correctMaintenance = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid(), reason: text.trim().min(1), changes })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("correct_maintenance", { p_id: data.id, p_changes: data.changes, p_reason: data.reason });
  if (result.error) throw new Error("Correction could not be saved. Fleet Manager authorization and valid correction details are required.");
  return { completed: true };
});
export const completeMaintenance = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid(), cost: moneySchema, notes: text })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("complete_maintenance", { p_id: data.id, p_cost: data.cost, p_notes: data.notes });
  if (result.error) throw new Error("Maintenance could not be completed. Check assignment and work status.");
  return { completed: true };
});
export const setVehicleAvailability = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid(), status: z.enum(["available", "unavailable", "retired"]), reason: text.trim().min(1) })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("set_vehicle_availability", { p_vehicle: data.id, p_status: data.status, p_reason: data.reason });
  if (result.error) throw new Error("Vehicle availability could not be changed. Check protected state and active use.");
  return { completed: true };
});