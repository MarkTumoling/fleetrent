import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSystemCheck = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", { _role: "administrator" });
    if (role.error || !role.data) throw new Error("Only active administrators can access System Check.");
    const [ping, check] = await Promise.all([context.supabase.rpc("system_ping"), context.supabase.rpc("system_check")]);
    if (ping.error || check.error || !check.data || typeof check.data !== "object" || Array.isArray(check.data)) throw new Error("The connected backend could not be checked.");
    const result = check.data;
    const tables = result["tables"];
    const withoutRls = result["tables_without_rls"];
    const roles = result["roles"];
    const settings = result["settings"];
    if (typeof tables !== "number" || typeof withoutRls !== "number" || typeof roles !== "number" || typeof settings !== "number") throw new Error("System Check returned an unexpected result.");
    return { reachable: true, administrator: true, checkedAt: ping.data, tables, withoutRls, roles, settings };
  });