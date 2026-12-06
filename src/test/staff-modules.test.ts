import { describe, expect, it } from "vitest";
import { validateStaffSearch, customerInput, inspectionInput, userInput } from "@/lib/staff-modules";
import { customerListSchema, inspectionListSchema, userListSchema } from "@/lib/schemas";
import { canAccessAny } from "@/lib/permissions";

describe("staff review module safety", () => {
  it("keeps Customers available to Rental Officers and Finance Officers, not Mechanics", () => {
    expect(canAccessAny(["rental_officer"], "/staff/customers")).toBe(true);
    expect(canAccessAny(["finance_officer"], "/staff/customers")).toBe(true);
    expect(canAccessAny(["mechanic"], "/staff/customers")).toBe(false);
  });
  it("restricts Users and Settings to Administrators in existing navigation", () => {
    expect(canAccessAny(["administrator"], "/staff/users")).toBe(true);
    expect(canAccessAny(["finance_officer"], "/staff/users")).toBe(false);
    expect(canAccessAny(["administrator"], "/staff/settings")).toBe(true);
    expect(canAccessAny(["rental_officer"], "/staff/settings")).toBe(false);
  });
  it("bounds list pages and recovers malformed URL state", () => {
    expect(validateStaffSearch({ page: "-2" }).page).toBe(1);
    expect(validateStaffSearch({ page: "200000" }).page).toBe(100000);
    expect(validateStaffSearch({ page: "NaN", direction: "invalid" })).toMatchObject({ page: 1, direction: "desc" });
  });
  it("does not pass arbitrary database sort columns from URL parameters", () => {
    expect(customerListSchema.parse(customerInput({ sort: "id_number" })).sort).toBe("name");
    expect(inspectionListSchema.parse(inspectionInput({ sort: "secret" })).sort).toBe("date");
    expect(userListSchema.parse(userInput({ sort: "password" })).sort).toBe("created");
  });
});
