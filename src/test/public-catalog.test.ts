import { describe, it, expect } from "vitest";
import { publicVehicleSchema, publicationSchema } from "@/lib/public-catalog";
const id = "00000000-0000-4000-8000-000000000001";
const publicVehicle = {
  id,
  brand: "Toyota",
  model: "Vios",
  year: 2026,
  vehicle_type: "sedan",
  transmission: "automatic",
  fuel_type: "gasoline",
  seating_capacity: 5,
  daily_rate: 2000,
  status: "available",
  image: null,
};
describe("approved public catalog boundaries", () => {
  it.each(["plate_number", "vin", "odometer_km", "notes", "created_by"])(
    "rejects private %s in the public DTO",
    (field) => {
      expect(publicVehicleSchema.safeParse({ ...publicVehicle, [field]: "private" }).success).toBe(
        false,
      );
    },
  );
  it("rejects internal rental/maintenance state labels", () => {
    expect(publicVehicleSchema.safeParse({ ...publicVehicle, status: "rented" }).success).toBe(
      false,
    );
    expect(publicVehicleSchema.safeParse({ ...publicVehicle, status: "maintenance" }).success).toBe(
      false,
    );
  });
  it("requires explicit publication choice", () => {
    expect(publicationSchema.safeParse({ vehicle: id }).success).toBe(false);
  });
  it("does not implicitly approve photographs", () => {
    expect(publicationSchema.parse({ vehicle: id, publish: true }).photoIds).toEqual([]);
  });
  it("rejects duplicate photo approval", () => {
    expect(
      publicationSchema.safeParse({ vehicle: id, publish: true, photoIds: [id, id] }).success,
    ).toBe(false);
  });
});
