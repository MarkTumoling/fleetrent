import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { operationListSchema, operationDecisionSchema } from "@/lib/schemas";
import { OPERATION_CONFIG, OPERATION_PAGE_SIZE, type OperationRow } from "@/lib/operations";

export const getOperations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(operationListSchema)
  .handler(async ({ data, context }) => {
    const config = OPERATION_CONFIG[data.kind];
    const access = await context.supabase.rpc("has_any_role", { _roles: config.roles });
    if (access.error || !access.data) throw new Error("You do not have access to these records.");
    if (data.status && !config.statuses.includes(data.status)) throw new Error("Invalid status filter.");
    const from = (data.page - 1) * OPERATION_PAGE_SIZE;
    const to = from + OPERATION_PAGE_SIZE - 1;
    const pattern = `%${data.search.replace(/[%_\\]/g, "\\$&")}%`;
    const ascending = data.direction === "asc";
    let rows: OperationRow[] = [];
    let total = 0;
    switch (data.kind) {
      case "maintenance": {
        const order = { reference: "record_code", date: "scheduled_date", status: "status", amount: "cost" }[data.sort];
        let query = context.supabase.from("maintenance_records").select("id,record_code,title,status,scheduled_date,cost,vehicles(plate_number)", { count: "exact" }).ilike("record_code", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending, nullsFirst: false }).order("id").range(from, to);
        if (result.error) throw new Error("Maintenance records could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.record_code, title: `${r.title} · ${r.vehicles?.plate_number ?? "Vehicle"}`, status: r.status, date: r.scheduled_date, amount: r.cost })); total = result.count ?? 0;
        break;
      }
      case "fleet": {
        const order = { reference: "plate_number", date: "updated_at", status: "status", amount: "daily_rate" }[data.sort];
        let query = context.supabase.from("vehicles").select("id,plate_number,brand,model,year,status,daily_rate,updated_at", { count: "exact" }).ilike("plate_number", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Fleet records could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.plate_number, title: `${r.year} ${r.brand} ${r.model}`, status: r.status, date: r.updated_at, amount: r.daily_rate })); total = result.count ?? 0;
        break;
      }
      case "reservations": {
        const order = { reference: "reservation_code", date: "pickup_at", status: "status", amount: "estimated_total" }[data.sort];
        let query = context.supabase.from("reservations").select("id,reservation_code,status,pickup_at,return_at,estimated_total,vehicles(plate_number,brand,model)", { count: "exact" }).ilike("reservation_code", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Reservations could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.reservation_code, title: r.vehicles ? `${r.vehicles.plate_number} · ${r.vehicles.brand} ${r.vehicles.model}` : "Vehicle", status: r.status, date: r.pickup_at, amount: r.estimated_total })); total = result.count ?? 0;
        break;
      }
      case "rentals": {
        const order = { reference: "rental_code", date: "expected_return_at", status: "status", amount: "expected_return_at" }[data.sort];
        let query = context.supabase.from("rentals").select("id,rental_code,status,expected_return_at,vehicles(plate_number,brand,model)", { count: "exact" }).ilike("rental_code", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Rentals could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.rental_code, title: r.vehicles ? `${r.vehicles.plate_number} · ${r.vehicles.brand} ${r.vehicles.model}` : "Vehicle", status: r.status, date: r.expected_return_at, amount: null })); total = result.count ?? 0;
        break;
      }
      case "invoices": {
        const order = { reference: "invoice_number", date: "issued_at", status: "status", amount: "balance_due" }[data.sort];
        let query = context.supabase.from("invoices").select("id,invoice_number,status,issued_at,balance_due,total_amount", { count: "exact" }).ilike("invoice_number", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Invoices could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.invoice_number, title: `Total PHP ${r.total_amount}`, status: r.status, date: r.issued_at, amount: r.balance_due })); total = result.count ?? 0;
        break;
      }
      case "payments": {
        const order = { reference: "payment_code", date: "paid_at", status: "status", amount: "amount" }[data.sort];
        let query = context.supabase.from("payments").select("id,payment_code,status,paid_at,amount,method,invoices(invoice_number)", { count: "exact" }).ilike("payment_code", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Payments could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.payment_code, title: `${r.invoices?.invoice_number ?? "Invoice"} · ${r.method.replaceAll("_", " ")}`, status: r.status, date: r.paid_at, amount: r.amount })); total = result.count ?? 0;
        break;
      }
      case "penalties": {
        const order = { reference: "id", date: "created_at", status: "status", amount: "amount" }[data.sort];
        let query = context.supabase.from("penalties").select("id,penalty_type,description,status,created_at,amount,rentals(rental_code)", { count: "exact" }).ilike("penalty_type", pattern);
        if (data.status) query = query.eq("status", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Penalties could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: r.id, reference: r.rentals?.rental_code ?? r.id, title: `${r.penalty_type.replaceAll("_", " ")} · ${r.description ?? ""}`, status: r.status, date: r.created_at, amount: r.amount })); total = result.count ?? 0;
        break;
      }
      case "audit": {
        const order = { reference: "table_name", date: "created_at", status: "action", amount: "created_at" }[data.sort];
        let query = context.supabase.from("audit_logs").select("id,table_name,record_id,actor_id,action,created_at,old_data,new_data", { count: "exact" }).ilike("table_name", pattern);
        if (data.status) query = query.eq("action", data.status);
        const result = await query.order(order, { ascending }).order("id").range(from, to);
        if (result.error) throw new Error("Audit history could not be loaded.");
        rows = (result.data ?? []).map(r => ({ id: String(r.id), reference: r.table_name, title: `${r.record_id ?? "System"} · ${r.actor_id ?? "System"}`, status: r.action, date: r.created_at, amount: null, before: r.old_data, after: r.new_data })); total = result.count ?? 0;
        break;
      }
    }
    return { rows, total };
  });

export const getMaintenanceRecord = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const access = await context.supabase.rpc("has_any_role", { _roles: OPERATION_CONFIG.maintenance.roles });
    if (access.error || !access.data) throw new Error("You cannot view maintenance records.");
    const result = await context.supabase.from("maintenance_records").select("*").eq("id", data.id).single();
    if (result.error) throw new Error("This maintenance record could not be loaded.");
    return result.data;
  });

export const decideOperation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(operationDecisionSchema)
  .handler(async ({ data, context }) => {
    let error;
    switch (data.action) {
      case "approve": ({ error } = await context.supabase.rpc("approve_reservation", { p_id: data.id })); break;
      case "reject": ({ error } = await context.supabase.rpc("reject_reservation", { p_id: data.id, p_reason: data.reason })); break;
      case "cancel": ({ error } = await context.supabase.rpc("cancel_reservation", { p_id: data.id, p_reason: data.reason })); break;
      case "availability": {
        if (!data.status) throw new Error("Choose an availability status.");
        ({ error } = await context.supabase.rpc("set_vehicle_availability", { p_vehicle: data.id, p_status: data.status, p_reason: data.reason })); break;
      }
      case "void": ({ error } = await context.supabase.rpc("void_payment", { p_id: data.id, p_reason: data.reason })); break;
      case "waive": ({ error } = await context.supabase.rpc("waive_penalty", { p_id: data.id, p_reason: data.reason })); break;
    }
    if (error) throw new Error("The change was not saved. Check your role and the record's current status.");
    return { saved: true };
  });