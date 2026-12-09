import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { moneySchema, paymentInputSchema } from "@/lib/schemas";
const decision = z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(2000) });
export const voidPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(decision).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("void_payment", { p_id: data.id, p_reason: data.reason });
  if (result.error) throw new Error("Payment could not be voided.");
  return { completed: true };
});
export const waivePenalty = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(decision).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("waive_penalty", { p_id: data.id, p_reason: data.reason });
  if (result.error) throw new Error("Penalty could not be waived. Check permission, status and outstanding balance.");
  return { completed: true };
});
export const applyDiscount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(decision.extend({ amount: moneySchema })).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("apply_invoice_discount", { p_invoice: data.id, p_amount: data.amount, p_reason: data.reason });
  if (result.error) throw new Error("Discount could not be approved. Check the 10% limit and outstanding balance.");
  return { completed: true };
});
export const recordInvoicePayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(paymentInputSchema).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("record_payment", { p_invoice: data.invoice, p_amount: data.amount, p_method: data.method, p_reference: data.reference, p_paid_at: data.paidAt });
  if (result.error) throw new Error("Payment was not saved. Check the invoice balance, date, method and your Finance Officer role.");
  return { id: result.data };
});
