import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { signInSchema } from "@/lib/auth-schemas";
import { ROLES, type AppRole } from "@/lib/permissions";

export const signIn = createServerFn({ method: "POST" })
  .inputValidator(signInSchema)
  .handler(async ({ data }) => {
    // The trusted login flow owns account-lockout checks and outcome recording.
    // It does not return any account existence, lockout row, or provider details.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const allowed = await supabaseAdmin.rpc("fn_check_login_allowed", { p_email: data.email });
    if (allowed.error) throw new Error("Sign-in is temporarily unavailable.");
    if (!allowed.data) throw new Error("Sign-in is temporarily unavailable for this account. Try again in 15 minutes.");
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Sign-in is temporarily unavailable.");
    const { createLoginClient } = await import("./auth.server");
    const client = createLoginClient(url, key);
    const result = await client.auth.signInWithPassword(data);
    if (result.error || !result.data.session) {
      if (result.error?.status === 400 || result.error?.status === 401) {
        const recorded = await supabaseAdmin.rpc("record_login_outcome", { p_email: data.email, p_success: false });
        if (recorded.error) throw new Error("Sign-in is temporarily unavailable.");
      }
      throw new Error("Unable to sign in. Check your email, password and confirmation email.");
    }
    const recorded = await supabaseAdmin.rpc("record_login_outcome", { p_email: data.email, p_success: true });
    if (recorded.error) throw new Error("Sign-in could not be recorded. Please try again.");
    return { access_token: result.data.session.access_token, refresh_token: result.data.session.refresh_token };
  });

export const getCurrentAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await context.supabase.from("profiles").select("id,full_name,status").eq("id", context.userId).single();
    if (profile.error) throw new Error("Your account profile could not be loaded.");
    const checks = await Promise.all(ROLES.map(async role => {
      const result = await context.supabase.rpc("has_role", { _role: role });
      if (result.error) throw new Error("Your account permissions could not be verified.");
      return result.data ? role : null;
    }));
    return { profile: profile.data, roles: checks.filter((role): role is AppRole => role !== null) };
  });