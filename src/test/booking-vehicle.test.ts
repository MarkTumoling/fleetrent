import { describe, expect, it } from "vitest";
import { attachBookingVehicles, bookingVehicleSchema } from "@/lib/booking-vehicle";

const id = "00000000-0000-4000-8000-000000000001";
const identity = { id, brand: "Toyota", model: "Vios" };

describe("minimal customer booking vehicle identity", () => {
  it.each(["plate_number", "vin", "odometer_km", "notes", "created_by"])(
    "rejects internal fleet field %s",
    (field) => {
      expect(bookingVehicleSchema.safeParse({ ...identity, [field]: "internal" }).success).toBe(
        false,
      );
    },
  );
  it("keeps only brand and model in the attached vehicle summary", () => {
    const rows = attachBookingVehicles([{ vehicle_id: id, daily_rate_snapshot: 1800 }], [identity]);
    expect(rows[0]?.vehicles).toEqual({ brand: "Toyota", model: "Vios" });
    expect(rows[0]?.daily_rate_snapshot).toBe(1800);
  });
  it("does not substitute another vehicle when an identity is unavailable", () => {
    const rows = attachBookingVehicles(
      [{ vehicle_id: "00000000-0000-4000-8000-000000000002" }],
      [identity],
    );
    expect(rows[0]?.vehicles).toBeNull();
  });
});
