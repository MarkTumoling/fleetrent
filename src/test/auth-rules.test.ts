import { describe, expect, it } from "vitest";
import { safeDestination, signInSchema, signUpSchema } from "@/lib/auth-schemas";
describe("auth input and redirect boundaries", () => {
  it("rejects external and protocol-relative destinations", () => {
    for (const path of ["https://example.com", "//example.com", "/\\example.com", "/auth", "/login", "/reset-password"]) expect(safeDestination(path)).toBeNull();
    expect(safeDestination("/staff/system-check")).toBe("/staff/system-check");
  });
  it("uses normalized real email, not username credentials", () => {
    expect(signInSchema.parse({ email: " Person@Example.com ", password: "test-password" }).email).toBe("person@example.com");
    expect(signInSchema.safeParse({ email: "username", password: "test-password" }).success).toBe(false);
  });
  it("requires profile name at registration", () => {
    expect(signUpSchema.safeParse({ email: "person@example.com", password: "test-password", fullName: "" }).success).toBe(false);
  });
});