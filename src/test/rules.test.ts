import { describe, expect, it } from "vitest";
import { canAccess, navForRole } from "@/lib/permissions";
import { dateRangeSchema, moneySchema, phPhoneSchema, plateNumberSchema } from "@/lib/schemas";

describe("permissions", () => {
  it("customer has no staff pages", () => expect(navForRole("customer")).toHaveLength(0));
  it("mechanic cannot open payments", () => expect(canAccess("mechanic", "/staff/payments")).toBe(false));
  it("finance officer can open payments", () => expect(canAccess("finance_officer", "/staff/payments")).toBe(true));
  it("administrator sees all 13 staff pages", () => expect(navForRole("administrator")).toHaveLength(13));
});

describe("schemas", () => {
  it("normalises PH phone", () => expect(phPhoneSchema.parse("0917 123 4567")).toBe("+639171234567"));
  it("rejects landline-length phone", () => expect(phPhoneSchema.safeParse("091712345").success).toBe(false));
  it("normalises plate", () => expect(plateNumberSchema.parse("abc-1234")).toBe("ABC 1234"));
  it("rejects 3-decimal money", () => expect(moneySchema.safeParse(10.555).success).toBe(false));
  it("rejects negative money", () => expect(moneySchema.safeParse(-1).success).toBe(false));
  it("rejects end before start", () => expect(dateRangeSchema.safeParse({ start: "2026-01-02", end: "2026-01-01" }).success).toBe(false));
});
