// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
// Read-only numeric helper tests. Service-role success is NOT authorization evidence.
// No accounts, sign-in attempts, files, rentals, or other fixtures are created.
const suite = url && key ? describe : describe.skip;
function client() {
  if (!url || !key) throw new Error("Read-only database test connection unavailable");
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  } } });
}
suite("live database arithmetic (no writes)", () => {
  it.each([[59 * 60, 0], [60 * 60, 0], [61 * 60, 2.5], [75 * 60, 37.5], [90 * 60, 75], [120 * 60, 150], [121 * 60, 152.5], [60 * 60 + 1, 0.04]])("prorates %i elapsed late seconds to PHP %f", async (seconds, expectedFee) => {
    const expected = new Date("2026-11-26T00:00:00Z");
    const actual = new Date(expected.getTime() + seconds * 1000);
    const result = await client().rpc("calculate_late_fee", { p_expected: expected.toISOString(), p_actual: actual.toISOString() });
    expect(result.error).toBeNull();
    expect(result.data?.[0]?.late_fee).toBe(expectedFee);
    expect(result.data?.[0]?.chargeable_minutes).toBeCloseTo(Math.max(0, seconds / 60 - 60), 8);
  });
  it("discounts eligible charges before 12% added tax and then subtracts payments", async () => {
    const result = await client().rpc("calculate_invoice_amounts", { p_base: 1000, p_discount: 100, p_penalties: 150, p_paid: 500 });
    expect(result.error).toBeNull();
    expect(result.data?.[0]).toEqual({ taxable_subtotal: 900, tax_amount: 108, total_amount: 1158, balance_due: 658 });
  });
  it("does not discount or tax penalties", async () => {
    const db = client();
    const a = await db.rpc("calculate_invoice_amounts", { p_base: 1000, p_discount: 100, p_penalties: 0 });
    const b = await db.rpc("calculate_invoice_amounts", { p_base: 1000, p_discount: 100, p_penalties: 150 });
    expect(a.error).toBeNull(); expect(b.error).toBeNull();
    const before = a.data?.[0]; const after = b.data?.[0];
    if (!before || !after) throw new Error("Invoice helper returned no result");
    expect(after.tax_amount).toBe(before.tax_amount);
    expect(after.total_amount - before.total_amount).toBe(150);
  });
  it("rejects a discount over the configured 10% maximum", async () => {
    const result = await client().rpc("calculate_invoice_amounts", { p_base: 1000, p_discount: 101, p_penalties: 150 });
    expect(result.error?.code).toBe("23514");
  });
  it.each([24, 30 * 24])("accepts the %i-hour rental boundary", async hours => {
    const start = new Date("2026-11-26T00:00:00Z");
    const result = await client().rpc("validate_rental_period", { p_pickup: start.toISOString(), p_return: new Date(start.getTime() + hours * 3600000).toISOString() });
    expect(result.error).toBeNull();
  });
  it.each([24 * 3600 - 1, 30 * 86400 + 1])("rejects rental duration %i seconds outside approved limits", async seconds => {
    const start = new Date("2026-11-26T00:00:00Z");
    const result = await client().rpc("validate_rental_period", { p_pickup: start.toISOString(), p_return: new Date(start.getTime() + seconds * 1000).toISOString() });
    expect(result.error?.code).toBe("23514");
  });
});