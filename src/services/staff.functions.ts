import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  customerListSchema, customerUpdateSchema, inspectionListSchema, userListSchema, userStatusSchema, userRoleSchema,
  settingUpdateSchema, CUSTOMER_VERIFICATION, INSPECTION_TYPES, PROFILE_STATUSES,
} from "@/lib/schemas";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const STAFF_PAGE_SIZE = 20;
type Client = SupabaseClient<Database>;
async function hasAny(client: Client, roles: string[]) {
  const r = await client.rpc("has_any_role", { _roles: roles });
  return !r.error && r.data === true;
}
async function requireAny(client: Client, roles: string[], message: string) {
  if (!(await hasAny(client, roles))) throw new Error(message);
}
/** Strip PostgREST filter syntax characters so search text cannot alter the filter. */
const safeSearch = (s: string) => s.replace(/[,()*%_\\:."']/g, " ").trim();
const range = (page: number) => { const from = (page - 1) * STAFF_PAGE_SIZE; return [from, from + STAFF_PAGE_SIZE - 1] as const; };
const lastFour = (v: string) => `••••${v.slice(-4)}`;

export interface CustomerRow { id: string; code: string; name: string; verification: string; account: string | null; idLast4: string; licenseLast4: string; licenseExpiry: string | null }

export const listCustomers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(customerListSchema)
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const officer = await hasAny(db, ["rental_officer"]);
    if (!officer) {
      await requireAny(db, ["fleet_manager", "finance_officer", "administrator"], "You do not have access to customer records.");
      const r = await db.rpc("list_masked_customers", { p_search: safeSearch(data.search), p_page: data.page - 1, p_size: STAFF_PAGE_SIZE });
      if (r.error) throw new Error("Customer records could not be loaded.");
      const rows: CustomerRow[] = (r.data ?? []).map(c => ({ id: c.id, code: c.customer_code, name: c.full_name, verification: c.verification_status, account: null, idLast4: `••••${c.id_last_four}`, licenseLast4: `••••${c.license_last_four}`, licenseExpiry: null }));
      return { rows, total: Number(r.data?.[0]?.total_count ?? 0), canManage: false, limited: true };
    }
    if (data.status && !(CUSTOMER_VERIFICATION as readonly string[]).includes(data.status)) throw new Error("Invalid status filter.");
    const [from, to] = range(data.page);
    const term = safeSearch(data.search);
    let q = db.from("customers").select("id,customer_code,first_name,last_name,verification_status,account_status,id_number,license_number,license_expiry", { count: "exact" });
    if (term) q = q.or(`first_name.ilike.*${term}*,last_name.ilike.*${term}*,customer_code.ilike.*${term}*`);
    if (data.status) q = q.eq("verification_status", data.status);
    const ascending = data.direction === "asc";
    q = data.sort === "code" ? q.order("customer_code", { ascending }) : data.sort === "created" ? q.order("created_at", { ascending }) : q.order("last_name", { ascending }).order("first_name", { ascending });
    const r = await q.order("id").range(from, to);
    if (r.error) throw new Error("Customer records could not be loaded.");
    const rows: CustomerRow[] = (r.data ?? []).map(c => ({ id: c.id, code: c.customer_code, name: `${c.first_name} ${c.last_name}`, verification: c.verification_status, account: c.account_status, idLast4: lastFour(c.id_number), licenseLast4: lastFour(c.license_number), licenseExpiry: c.license_expiry }));
    return { rows, total: r.count ?? 0, canManage: true, limited: false };
  });

export const updateCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(customerUpdateSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["rental_officer"], "Only Rental Officers can change customer verification or account status.");
    const patch: Database["public"]["Tables"]["customers"]["Update"] = {};
    if (data.verification_status) {
      patch.verification_status = data.verification_status;
      patch.verified_by = data.verification_status === "verified" ? context.userId : null;
      patch.verified_at = data.verification_status === "verified" ? new Date().toISOString() : null;
    }
    if (data.account_status) patch.account_status = data.account_status;
    const r = await context.supabase.from("customers").update(patch).eq("id", data.id).select("id");
    if (r.error) throw new Error(r.error.message.includes("License") ? "The customer's license is expired, so they cannot be verified." : "The change was not saved.");
    if (!r.data?.length) throw new Error("Customer not found or not editable.");
    return { saved: true };
  });

export interface InspectionRow { id: string; type: string; rental: string; plate: string; odometer: number; fuel: string; condition: string | null; date: string; remarks: string | null }
export const listInspections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(inspectionListSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["rental_officer", "fleet_manager", "mechanic", "administrator"], "You do not have access to inspections.");
    if (data.status && !(INSPECTION_TYPES as readonly string[]).includes(data.status)) throw new Error("Invalid type filter.");
    const [from, to] = range(data.page);
    const term = safeSearch(data.search);
    let q = context.supabase.from("vehicle_inspections").select("id,inspection_type,odometer_km,fuel_level,overall_condition,inspected_at,remarks,vehicles!inner(plate_number),rentals!inner(rental_code)", { count: "exact" });
    if (term) q = q.ilike("rentals.rental_code", `%${term}%`);
    if (data.status) q = q.eq("inspection_type", data.status);
    const r = await q.order(data.sort === "odometer" ? "odometer_km" : "inspected_at", { ascending: data.direction === "asc" }).order("id").range(from, to);
    if (r.error) throw new Error("Inspections could not be loaded.");
    const rows: InspectionRow[] = (r.data ?? []).map(i => ({ id: i.id, type: i.inspection_type, rental: i.rentals.rental_code, plate: i.vehicles.plate_number, odometer: i.odometer_km, fuel: i.fuel_level, condition: i.overall_condition, date: i.inspected_at, remarks: i.remarks }));
    return { rows, total: r.count ?? 0 };
  });
export const getInspectionItems = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.from("inspection_items").select("id,item,condition,remarks").eq("inspection_id", data.id).order("item");
    if (r.error) throw new Error("Checklist items could not be loaded.");
    return r.data ?? [];
  });

const VEHICLE_STATUSES = ["available", "reserved", "rented", "maintenance", "unavailable", "retired"] as const;
const REPORT_ROW_CAP = 1000;
export const getReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    await requireAny(db, ["fleet_manager", "finance_officer", "administrator"], "You do not have access to reports.");
    const [finance, fleet] = await Promise.all([hasAny(db, ["finance_officer", "administrator"]), hasAny(db, ["fleet_manager", "administrator"])]);
    const counts = await Promise.all(VEHICLE_STATUSES.map(async s => {
      const r = await db.from("vehicles").select("id", { count: "exact", head: true }).eq("status", s);
      if (r.error) throw new Error("Fleet figures could not be loaded.");
      return { status: s, count: r.count ?? 0 };
    }));
    let financeReport: { outstandingCount: number; outstandingTotal: number; months: { month: string; collected: number; payments: number }[]; truncated: boolean } | null = null;
    if (finance) {
      const since = new Date(); since.setUTCMonth(since.getUTCMonth() - 5, 1); since.setUTCHours(0, 0, 0, 0);
      const [inv, pay] = await Promise.all([
        db.from("invoices").select("balance_due", { count: "exact" }).in("status", ["issued", "partially_paid"]).gt("balance_due", 0).limit(REPORT_ROW_CAP),
        db.from("payments").select("amount,paid_at", { count: "exact" }).eq("status", "recorded").gte("paid_at", since.toISOString()).limit(REPORT_ROW_CAP),
      ]);
      if (inv.error || pay.error) throw new Error("Finance figures could not be loaded.");
      const byMonth = new Map<string, { collected: number; payments: number }>();
      for (const p of pay.data ?? []) {
        const m = new Date(new Date(p.paid_at).getTime() + 8 * 3600_000).toISOString().slice(0, 7);
        const e = byMonth.get(m) ?? { collected: 0, payments: 0 }; e.collected = Math.round((e.collected + Number(p.amount)) * 100) / 100; e.payments++; byMonth.set(m, e);
      }
      financeReport = {
        outstandingCount: inv.count ?? 0,
        outstandingTotal: Math.round((inv.data ?? []).reduce((s, i) => s + Number(i.balance_due), 0) * 100) / 100,
        months: [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v })),
        truncated: (inv.count ?? 0) > REPORT_ROW_CAP || (pay.count ?? 0) > REPORT_ROW_CAP,
      };
    }
    let maintenance: { plate: string; task: string; due: string | null }[] | null = null;
    if (fleet) {
      const horizon = new Date(Date.now() + 8 * 3600_000 + 14 * 86400_000).toISOString().slice(0, 10);
      const r = await db.from("maintenance_schedules").select("task,next_due_date,vehicles(plate_number)").eq("active", true).lte("next_due_date", horizon).order("next_due_date").limit(20);
      if (r.error) throw new Error("Maintenance figures could not be loaded.");
      maintenance = (r.data ?? []).map(s => ({ plate: s.vehicles?.plate_number ?? "Vehicle", task: s.task, due: s.next_due_date }));
    }
    return { fleet: counts, finance: financeReport, maintenance };
  });

export interface UserRow { id: string; name: string; email: string; phone: string | null; status: string; roles: string[]; created: string; lastLogin: string | null }
export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(userListSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["administrator"], "Only Administrators can manage users.");
    if (data.status && !(PROFILE_STATUSES as readonly string[]).includes(data.status)) throw new Error("Invalid status filter.");
    const [from, to] = range(data.page);
    const term = safeSearch(data.search);
    let q = context.supabase.from("profiles").select("id,full_name,email,phone,status,created_at,last_login_at,user_roles!user_roles_user_id_fkey(roles(code))", { count: "exact" });
    if (term) q = q.or(`full_name.ilike.*${term}*,email.ilike.*${term}*`);
    if (data.status) q = q.eq("status", data.status);
    const col = { name: "full_name", email: "email", created: "created_at", status: "status" }[data.sort];
    const r = await q.order(col, { ascending: data.direction === "asc" }).order("id").range(from, to);
    if (r.error) throw new Error("Users could not be loaded.");
    const rows: UserRow[] = (r.data ?? []).map(p => ({ id: p.id, name: p.full_name, email: p.email, phone: p.phone, status: p.status, created: p.created_at, lastLogin: p.last_login_at, roles: (p.user_roles ?? []).map(u => u.roles?.code).filter((c): c is string => Boolean(c)) }));
    return { rows, total: r.count ?? 0, me: context.userId };
  });
export const setUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(userStatusSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["administrator"], "Only Administrators can change account status.");
    const patch: Database["public"]["Tables"]["profiles"]["Update"] = { status: data.status };
    if (data.status === "active") { patch.approved_by = context.userId; patch.approved_at = new Date().toISOString(); }
    const r = await context.supabase.from("profiles").update(patch).eq("id", data.id).select("id");
    if (r.error || !r.data?.length) throw new Error("The account status was not saved.");
    return { saved: true };
  });
export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(userRoleSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["administrator"], "Only Administrators can change roles.");
    const role = await context.supabase.from("roles").select("id").eq("code", data.role).single();
    if (role.error) throw new Error("That role could not be found.");
    const r = data.assign
      ? await context.supabase.from("user_roles").insert({ user_id: data.id, role_id: role.data.id, assigned_by: context.userId })
      : await context.supabase.from("user_roles").delete().eq("user_id", data.id).eq("role_id", role.data.id);
    if (r.error) throw new Error(r.error.code === "23505" ? "This user already has that role." : "The role change was not saved.");
    return { saved: true };
  });

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAny(context.supabase, ["administrator", "finance_officer"], "You do not have access to settings.");
    const [r, canEdit] = await Promise.all([context.supabase.from("system_settings").select("key,value,description,updated_at").order("key"), hasAny(context.supabase, ["administrator"])]);
    if (r.error) throw new Error("Settings could not be loaded.");
    return { rows: (r.data ?? []).map(s => ({ key: s.key, value: typeof s.value === "number" || typeof s.value === "string" ? s.value : JSON.stringify(s.value), description: s.description, updatedAt: s.updated_at })), canEdit };
  });
export const updateSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(settingUpdateSchema)
  .handler(async ({ data, context }) => {
    await requireAny(context.supabase, ["administrator"], "Only Administrators can change settings.");
    const r = await context.supabase.from("system_settings").update({ value: data.value, updated_by: context.userId }).eq("key", data.key).select("key");
    if (r.error || !r.data?.length) throw new Error("The setting was not saved.");
    return { saved: true };
  });
