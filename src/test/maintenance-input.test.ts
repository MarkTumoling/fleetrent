import { describe, expect, it } from "vitest";
import { maintenanceCorrectionSchema, maintenanceChangesSchema } from "@/lib/schemas";
import { toManilaInput, fromManilaInput } from "@/lib/operations";

const id = "9a32bb51-923f-47de-a706-ec604e7b670a";
describe("completed maintenance correction inputs (no database records)", () => {
  it("requires a nonblank correction reason", () => {
    expect(maintenanceCorrectionSchema.safeParse({ id, reason: "   ", changes: { title: "Corrected title" } }).success).toBe(false);
  });
  it.each(["vehicle_id", "maintenance_type", "assigned_mechanic", "schedule_id", "status"])("rejects the locked %s field", field => {
    expect(maintenanceChangesSchema.safeParse({ title: "Corrected title", [field]: "changed" }).success).toBe(false);
  });
  it("accepts only the nine approved correction fields", () => {
    const changes = { title: "Brake service", description: "Replaced pads", service_provider: "Service workshop", scheduled_date: "2026-12-01", started_at: "2026-12-01T01:00:00Z", completed_at: "2026-12-01T02:00:00Z", cost: 1200.50, odometer_km: 24000, notes: "Receipt reviewed" };
    expect(maintenanceChangesSchema.parse(changes)).toEqual(changes);
  });
  it("requires at least one correction", () => {
    expect(maintenanceChangesSchema.safeParse({}).success).toBe(false);
  });
  it("preserves actual Manila timestamps without browser-timezone conversion", () => {
    expect(toManilaInput("2026-12-01T01:02:03.456Z")).toBe("2026-12-01T09:02:03.456");
    expect(fromManilaInput("2026-12-01T09:02:03.456")).toBe("2026-12-01T01:02:03.456Z");
  });
});