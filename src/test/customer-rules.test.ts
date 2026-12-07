import { describe, it, expect } from "vitest";
import {
  catalogSchema,
  customerListSchema,
  reservationInputSchema,
  manilaInputToISO,
} from "@/lib/customer-schemas";
describe("customer input boundaries", () => {
  it("rejects reversed reservation dates", () => {
    expect(
      reservationInputSchema.safeParse({
        vehicle: "00000000-0000-4000-8000-000000000001",
        pickup: "2026-12-10T10:00:00+08:00",
        returnAt: "2026-12-09T10:00:00+08:00",
      }).success,
    ).toBe(false);
  });
  it("uses Manila time for reservation input", () => {
    expect(manilaInputToISO("2026-12-10T10:00")).toBe("2026-12-10T02:00:00.000Z");
  });
  it("rejects nonpositive pagination", () => {
    expect(catalogSchema.safeParse({ page: 0 }).success).toBe(false);
    expect(customerListSchema.safeParse({ page: 0 }).success).toBe(false);
  });
  it("rejects negative daily price", () => {
    expect(catalogSchema.safeParse({ maxPrice: -1 }).success).toBe(false);
  });
});
