import { z } from "zod";
export const publicVehicleSchema = z
  .object({
    id: z.uuid(),
    brand: z.string(),
    model: z.string(),
    year: z.number(),
    vehicle_type: z.string(),
    transmission: z.string(),
    fuel_type: z.string(),
    seating_capacity: z.number(),
    daily_rate: z.number().positive(),
    status: z.enum(["available", "unavailable"]),
    image: z.string().nullable(),
  })
  .strict();
export type CatalogVehicle = Omit<z.infer<typeof publicVehicleSchema>, "status"> & {
  status: string;
};
export type CatalogResult = { rows: CatalogVehicle[]; total: number; restricted: boolean };
export type VehicleResult = {
  vehicle: CatalogVehicle | null;
  images: { id: string; url: string | null; caption: string | null }[];
  restricted: boolean;
};
export const publicationSchema = z
  .object({
    vehicle: z.uuid(),
    publish: z.boolean(),
    photoIds: z.array(z.uuid()).max(30).default([]),
  })
  .refine((v) => new Set(v.photoIds).size === v.photoIds.length, "Select each photo only once.");
