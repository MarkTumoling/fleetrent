import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STAFF_ROLES, type StaffPath } from "@/lib/permissions";

export const getStaffDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const checks = await Promise.all(
      STAFF_ROLES.map(async (role) => {
        const r = await db.rpc("has_role", { _role: role });
        if (r.error) throw new Error("Your staff access could not be verified.");
        return r.data ? role : null;
      }),
    );
    const roles = checks.filter((role) => role !== null);
    if (!roles.length) throw new Error("An active staff role is required.");
    const admin = roles.includes("administrator");
    const cards: { label: string; count: number; to: StaffPath }[] = [];
    async function add(
      label: string,
      to: StaffPath,
      result: { count: number | null; error: unknown },
    ) {
      if (result.error) throw new Error(`${label} could not be loaded.`);
      cards.push({ label, to, count: result.count ?? 0 });
    }
    if (admin || roles.includes("rental_officer")) {
      await add(
        "Pending reservations",
        "/staff/reservations",
        await db
          .from("reservations")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
      );
      await add(
        "Active rentals",
        "/staff/rentals",
        await db
          .from("rentals")
          .select("id", { count: "exact", head: true })
          .in("status", ["active", "overdue"]),
      );
    }
    if (admin || roles.includes("fleet_manager")) {
      await add(
        "Available vehicles",
        "/staff/fleet",
        await db
          .from("vehicles")
          .select("id", { count: "exact", head: true })
          .eq("status", "available"),
      );
    }
    if (admin || roles.includes("fleet_manager") || roles.includes("mechanic")) {
      await add(
        "Open maintenance",
        "/staff/maintenance",
        await db
          .from("maintenance_records")
          .select("id", { count: "exact", head: true })
          .in("status", ["requested", "approved", "in_progress"]),
      );
    }
    if (admin || roles.includes("finance_officer")) {
      await add(
        "Outstanding invoices",
        "/staff/invoices",
        await db
          .from("invoices")
          .select("id", { count: "exact", head: true })
          .in("status", ["issued", "partially_paid"])
          .gt("balance_due", 0),
      );
      await add(
        "Recorded payments",
        "/staff/payments",
        await db
          .from("payments")
          .select("id", { count: "exact", head: true })
          .eq("status", "recorded"),
      );
    }
    if (admin)
      await add(
        "Pending accounts",
        "/staff/users",
        await db
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
      );
    return { cards };
  });
export const getStaffInvoice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_any_role", {
      _roles: ["finance_officer", "administrator"],
    });
    if (role.error || !role.data) throw new Error("You cannot view staff invoices.");
    const r = await context.supabase
      .from("invoices")
      .select(
        "id,invoice_number,status,subtotal,discount_amount,taxable_subtotal,tax_amount,penalty_total,total_amount,amount_paid,balance_due,issued_at",
      )
      .eq("id", data.id)
      .single();
    if (r.error) throw new Error("The invoice could not be loaded.");
    const [items, payments] = await Promise.all([
      context.supabase
        .from("invoice_items")
        .select("id,description,quantity,unit_price,line_total")
        .eq("invoice_id", data.id)
        .order("id")
        .limit(201),
      context.supabase
        .from("payments")
        .select("id,payment_code,amount,method,status,paid_at")
        .eq("invoice_id", data.id)
        .order("paid_at", { ascending: false })
        .limit(201),
    ]);
    if (items.error || payments.error) throw new Error("Invoice detail could not be loaded.");
    return {
      invoice: r.data,
      items: (items.data ?? []).slice(0, 200),
      payments: (payments.data ?? []).slice(0, 200),
      truncated: (items.data?.length ?? 0) > 200 || (payments.data?.length ?? 0) > 200,
    };
  });
export const getHandoverContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid(), mode: z.enum(["pickup", "return"]) }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _role: "rental_officer" });
    if (role.error || !role.data) throw new Error("Only Rental Officers can confirm handovers.");
    const db = context.supabase;
    if (data.mode === "pickup") {
      const r = await db
        .from("reservations")
        .select(
          "id,status,return_at,vehicles(odometer_km),rental_agreements(agreement_number,status)",
        )
        .eq("id", data.id)
        .single();
      if (r.error) throw new Error("Pickup eligibility could not be loaded.");
      return {
        odometer: r.data.vehicles?.odometer_km ?? 0,
        eligible:
          r.data.status === "approved" &&
          Boolean(r.data.rental_agreements && r.data.rental_agreements.status === "signed"),
        agreement: r.data.rental_agreements?.agreement_number ?? null,
      };
    }
    const r = await db
      .from("rentals")
      .select("id,status,rental_pickups(odometer_start,picked_up_at)")
      .eq("id", data.id)
      .single();
    if (r.error) throw new Error("Return eligibility could not be loaded.");
    return {
      odometer: r.data.rental_pickups?.odometer_start ?? 0,
      eligible: ["active", "overdue"].includes(r.data.status) && Boolean(r.data.rental_pickups),
      agreement: null,
    };
  });
export const notificationSearchSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  search: z.string().trim().max(100).default(""),
  status: z.enum(["all", "read", "unread"]).default("all"),
});
export const getNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(notificationSearchSchema)
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("notifications")
      .select("id,title,body,type,is_read,created_at", { count: "exact" })
      .eq("user_id", context.userId);
    if (data.status !== "all") q = q.eq("is_read", data.status === "read");
    if (data.search) q = q.ilike("title", `%${data.search.replace(/[%_\\]/g, "\\$&")}%`);
    const r = await q
      .order("created_at", { ascending: false })
      .order("id")
      .range((data.page - 1) * 20, data.page * 20 - 1);
    if (r.error) throw new Error("Your notifications could not be loaded.");
    return { rows: r.data ?? [], total: r.count ?? 0 };
  });
