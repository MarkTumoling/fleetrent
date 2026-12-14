import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { customerListSchema, reservationInputSchema } from "@/lib/customer-schemas";
import { attachBookingVehicles } from "@/lib/booking-vehicle";
type Client = SupabaseClient<Database>;
async function bookingVehicles<T extends { vehicle_id: string }>(db: Client, rows: T[]) {
  if (rows.length === 0) return attachBookingVehicles(rows, []);
  const result = await db.rpc("get_my_booking_vehicles", {
    p_ids: [...new Set(rows.map((row) => row.vehicle_id))],
  });
  if (result.error) throw new Error("Your booking vehicle information could not be loaded.");
  return attachBookingVehicles(rows, result.data ?? []);
}
export const saveCustomerLicensePath = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      path: z
        .string()
        .min(1)
        .max(1024)
        .refine(
          (value) => {
            const parts = value.split("/");
            if (parts.length !== 2) return false;

            const [profileId, filename] = parts;
            if (!profileId || !filename) return false;
            const dotIndex = filename.lastIndexOf(".");
            if (dotIndex < 0) return false;

            const fileId = filename.slice(0, dotIndex);
            const extension = filename.slice(dotIndex + 1).toLowerCase();

            return (
              z.string().uuid().safeParse(profileId).success &&
              z.string().uuid().safeParse(fileId).success &&
              (extension === "jpg" || extension === "png")
            );
          },
          { message: "Invalid license document path." },
        ),
    }),
  )
  .handler(async ({ data, context }) => {
    await owner(context.supabase);

    if (!data.path.startsWith(`${context.userId}/`)) {
      throw new Error("Invalid license document path.");
    }

    const result = await context.supabase.rpc("save_customer_license_path", {
      p_path: data.path,
    });

    if (result.error) {
      throw new Error("License document path could not be saved.");
    }

    return { saved: true, id: result.data };
  });
async function owner(db: Client) {
  const role = await db.rpc("has_role", { _role: "customer" });
  if (role.error || !role.data) throw new Error("An active customer account is required.");
  const c = await db.rpc("my_customer_id");
  if (c.error) throw new Error("Customer details could not be loaded.");
  return c.data;
}
export const getCustomerProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await owner(context.supabase);
    const [p, c] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("full_name,email,phone,status")
        .eq("id", context.userId)
        .single(),
      context.supabase
        .from("customers")
        .select(
          "customer_code,first_name,last_name,birth_date,address,contact_phone,contact_email,id_type,id_number,license_number,license_image_path,license_expiry,verification_status,account_status",
        )
        .eq("profile_id", context.userId)
        .maybeSingle(),
    ]);
    if (p.error || c.error) throw new Error("Your profile could not be loaded.");
    return { profile: p.data, customer: c.data };
  });
export const getCustomerOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const id = await owner(context.supabase);
    if (!id) return { upcoming: 0, active: 0, completed: 0, outstanding: 0 };
    const [a, b, c, d] = await Promise.all([
      context.supabase
        .from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("customer_id", id)
        .in("status", ["pending", "approved"]),
      context.supabase
        .from("rentals")
        .select("id", { count: "exact", head: true })
        .eq("customer_id", id)
        .in("status", ["active", "overdue"]),
      context.supabase
        .from("rentals")
        .select("id", { count: "exact", head: true })
        .eq("customer_id", id)
        .eq("status", "completed"),
      context.supabase
        .from("invoices")
        .select("balance_due")
        .eq("customer_id", id)
        .gt("balance_due", 0)
        .limit(1001),
    ]);
    if (a.error || b.error || c.error || d.error)
      throw new Error("Your account overview could not be loaded.");
    return {
      upcoming: a.count ?? 0,
      active: b.count ?? 0,
      completed: c.count ?? 0,
      outstanding:
        (d.data?.length ?? 0) > 1000 ? null : (d.data ?? []).reduce((s, i) => s + i.balance_due, 0),
    };
  });
export const listCustomerReservations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(customerListSchema)
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id) return { rows: [], total: 0 };
    let q = context.supabase
      .from("reservations")
      .select("id,reservation_code,vehicle_id,pickup_at,return_at,estimated_total,status", {
        count: "exact",
      })
      .eq("customer_id", id);
    if (data.search) q = q.ilike("reservation_code", `%${data.search.replace(/[%_]/g, "")}%`);
    if (data.status) q = q.eq("status", data.status);
    const r = await q
      .order("created_at", { ascending: data.sort === "oldest" })
      .order("id")
      .range((data.page - 1) * 20, data.page * 20 - 1);
    if (r.error) throw new Error("Your reservations could not be loaded.");
    return { rows: await bookingVehicles(context.supabase, r.data ?? []), total: r.count ?? 0 };
  });
export const getCustomerReservation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id) return null;
    const r = await context.supabase
      .from("reservations")
      .select(
        "id,reservation_code,vehicle_id,pickup_at,return_at,rental_days,daily_rate_snapshot,estimated_total,status,decision_reason,notes",
      )
      .eq("customer_id", id)
      .eq("id", data.id)
      .maybeSingle();
    if (r.error) throw new Error("Your reservation could not be loaded.");
    if (!r.data) return null;
    const rows = await bookingVehicles(context.supabase, [r.data]);
    return rows[0] ?? null;
  });
export const getCustomerAgreement = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ context, data }) => {
    const customerId = await owner(context.supabase);
    if (!customerId) return null;

    const reservation = await context.supabase
      .from("reservations")
      .select("id")
      .eq("id", data.id)
      .eq("customer_id", customerId)
      .maybeSingle();

    if (reservation.error) throw new Error("Agreement could not be loaded.");
    if (!reservation.data) return null;

    const result = await context.supabase
      .from("rental_agreements")
      .select(
        "id,agreement_number,status,terms_snapshot,agreed_daily_rate,start_at,end_at,deposit_amount",
      )
      .eq("reservation_id", data.id)
      .maybeSingle();

    if (result.error) throw new Error("Agreement could not be loaded.");
    return result.data;
  });
export const listCustomerRentals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(customerListSchema)
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id) return { rows: [], total: 0 };
    let q = context.supabase
      .from("rentals")
      .select("id,rental_code,vehicle_id,status,expected_return_at,actual_return_at,created_at", {
        count: "exact",
      })
      .eq("customer_id", id);
    if (data.search) q = q.ilike("rental_code", `%${data.search.replace(/[%_]/g, "")}%`);
    if (data.status) q = q.eq("status", data.status);
    const r = await q
      .order("created_at", { ascending: data.sort === "oldest" })
      .order("id")
      .range((data.page - 1) * 20, data.page * 20 - 1);
    if (r.error) throw new Error("Your rental history could not be loaded.");
    return { rows: await bookingVehicles(context.supabase, r.data ?? []), total: r.count ?? 0 };
  });
export const listCustomerInvoices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(customerListSchema)
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id) return { rows: [], total: 0 };
    let q = context.supabase
      .from("invoices")
      .select("id,invoice_number,total_amount,amount_paid,balance_due,status,issued_at", {
        count: "exact",
      })
      .eq("customer_id", id);
    if (data.search) q = q.ilike("invoice_number", `%${data.search.replace(/[%_]/g, "")}%`);
    if (data.status) q = q.eq("status", data.status);
    const r = await q
      .order("created_at", { ascending: data.sort === "oldest" })
      .order("id")
      .range((data.page - 1) * 20, data.page * 20 - 1);
    if (r.error) throw new Error("Your invoices could not be loaded.");
    return { rows: r.data ?? [], total: r.count ?? 0 };
  });
export const getCustomerInvoice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid(), page: z.number().int().min(1).default(1) }))
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id) return null;
    const i = await context.supabase
      .from("invoices")
      .select(
        "id,invoice_number,subtotal,discount_amount,taxable_subtotal,tax_amount,penalty_total,total_amount,amount_paid,balance_due,status,issued_at,due_date",
      )
      .eq("customer_id", id)
      .eq("id", data.id)
      .maybeSingle();
    if (i.error) throw new Error("Your invoice could not be loaded.");
    if (!i.data) return null;
    const [items, payments] = await Promise.all([
      context.supabase
        .from("invoice_items")
        .select("id,description,quantity,unit_price,line_total,item_type", { count: "exact" })
        .eq("invoice_id", data.id)
        .order("id")
        .range((data.page - 1) * 20, data.page * 20 - 1),
      context.supabase
        .from("payments")
        .select("id,payment_code,amount,method,paid_at,status,reference_number", { count: "exact" })
        .eq("invoice_id", data.id)
        .order("paid_at", { ascending: false })
        .order("id")
        .range((data.page - 1) * 20, data.page * 20 - 1),
    ]);
    if (items.error || payments.error)
      throw new Error("Invoice items or payments could not be loaded.");
    return {
      invoice: i.data,
      items: items.data ?? [],
      itemTotal: items.count ?? 0,
      payments: payments.data ?? [],
      paymentTotal: payments.count ?? 0,
    };
  });
export const quoteReservation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(reservationInputSchema)
  .handler(async ({ context, data }) => {
    await owner(context.supabase);
    const result = await context.supabase.rpc("quote_customer_reservation", {
      p_vehicle: data.vehicle,
      p_pickup: data.pickup,
      p_return: data.returnAt,
    });
    if (result.error) throw new Error("Check your rental dates. A quote could not be calculated.");
    const quote = result.data?.[0];
    return {
      available: quote?.available ?? false,
      quote: quote
        ? {
            rental_days: quote.rental_days,
            daily_rate: quote.daily_rate,
            subtotal: quote.subtotal,
          }
        : null,
    };
  });
export const createCustomerReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(reservationInputSchema)
  .handler(async ({ context, data }) => {
    const id = await owner(context.supabase);
    if (!id)
      throw new Error("Your customer details must be completed and verified before reserving.");
    const r = await context.supabase.rpc("create_customer_reservation", {
      p_vehicle: data.vehicle,
      p_pickup: data.pickup,
      p_return: data.returnAt,
      p_notes: data.notes,
    });
    if (r.error)
      throw new Error(
        "Reservation could not be submitted. Check customer verification, license expiry, rental dates and vehicle availability.",
      );
    return r.data;
  });
export const cancelCustomerReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ id: z.uuid(), reason: z.string().trim().min(1, "A reason is required.").max(2000) }),
  )
  .handler(async ({ context, data }) => {
    await owner(context.supabase);
    const r = await context.supabase.rpc("cancel_reservation", {
      p_id: data.id,
      p_reason: data.reason,
    });
    if (r.error)
      throw new Error(
        "Reservation could not be cancelled. It must be yours, pending or approved, and before pickup.",
      );
    return { ok: true };
  });
