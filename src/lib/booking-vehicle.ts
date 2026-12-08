import { z } from "zod";

// The database RPC independently checks booking ownership and returns only these fields.
export const bookingVehicleSchema = z
  .object({
    id: z.uuid(),
    brand: z.string(),
    model: z.string(),
  })
  .strict();
export type BookingVehicle = z.infer<typeof bookingVehicleSchema>;

export function attachBookingVehicles<T extends { vehicle_id: string }>(
  rows: T[],
  identities: BookingVehicle[],
) {
  const safe = identities.map((identity) => bookingVehicleSchema.parse(identity));
  const byId = new Map(safe.map((identity) => [identity.id, identity]));
  return rows.map((row) => {
    const identity = byId.get(row.vehicle_id);
    return {
      ...row,
      vehicles: identity ? { brand: identity.brand, model: identity.model } : null,
    };
  });
}
