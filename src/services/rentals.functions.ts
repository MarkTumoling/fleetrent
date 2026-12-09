import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pickupInputSchema, returnInputSchema } from "@/lib/schemas";
export const confirmPickup = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(pickupInputSchema).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("confirm_pickup", { p_reservation: data.reservation, p_odometer: data.odometer, p_fuel: data.fuel, p_checklist: data.checklist });
  if (result.error) throw new Error("Pickup could not be confirmed. Check eligibility, inspection and availability.");
  return result.data;
});
export const confirmReturn = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(returnInputSchema).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("confirm_return", { p_rental: data.rental, p_odometer: data.odometer, p_fuel: data.fuel, p_returned_at: data.returnedAt, p_checklist: data.checklist, p_damage: data.damage });
  if (result.error) throw new Error("Return could not be confirmed. Check actual time, inspection and rental status.");
  return result.data;
});