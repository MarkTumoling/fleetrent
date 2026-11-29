import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
const items = z.array(z.object({ item: z.enum(["exterior", "interior", "tires", "lights", "windshield", "engine", "accessories", "documents"]), condition: z.enum(["ok", "minor_issue", "damaged"]), remarks: z.string().max(1000).optional() })).length(8);
const fuel = z.enum(["empty", "quarter", "half", "three_quarter", "full"]);
export const confirmPickup = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ reservation: z.uuid(), odometer: z.number().int().nonnegative(), fuel, checklist: z.object({ customer_acknowledged: z.literal(true), items }) })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("confirm_pickup", { p_reservation: data.reservation, p_odometer: data.odometer, p_fuel: data.fuel, p_checklist: data.checklist });
  if (result.error) throw new Error("Pickup could not be confirmed. Check eligibility, inspection and availability.");
  return result.data;
});
export const confirmReturn = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ rental: z.uuid(), odometer: z.number().int().nonnegative(), fuel, returnedAt: z.iso.datetime({ offset: true }), checklist: z.object({ items, notes: z.string().max(2000).optional() }), damage: z.array(z.object({ description: z.string().min(1).max(2000), severity: z.enum(["minor", "moderate", "major"]), assessed_cost: z.number().nonnegative().optional() })).max(20) })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("confirm_return", { p_rental: data.rental, p_odometer: data.odometer, p_fuel: data.fuel, p_returned_at: data.returnedAt, p_checklist: data.checklist, p_damage: data.damage });
  if (result.error) throw new Error("Return could not be confirmed. Check actual time, inspection and rental status.");
  return result.data;
});