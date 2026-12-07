import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicationSchema } from "@/lib/public-catalog";
export const getVehiclePublication = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _role: "fleet_manager" });
    if (role.error || !role.data)
      throw new Error("Only active Fleet Managers can manage publication.");
    const [v, c, p, a] = await Promise.all([
      context.supabase
        .from("vehicles")
        .select("id,brand,model,status,daily_rate")
        .eq("id", data.id)
        .single(),
      context.supabase
        .from("public_vehicle_catalog")
        .select("is_published")
        .eq("id", data.id)
        .maybeSingle(),
      context.supabase
        .from("vehicle_images")
        .select("id,storage_path,caption")
        .eq("vehicle_id", data.id)
        .order("sort_order")
        .limit(31),
      context.supabase
        .from("public_vehicle_catalog_photos")
        .select("id")
        .eq("catalog_id", data.id)
        .order("sort_order")
        .limit(30),
    ]);
    if (v.error || c.error || p.error || a.error)
      throw new Error("Publication details could not be loaded.");
    return {
      vehicle: v.data,
      published: c.data?.is_published ?? false,
      photos: p.data ?? [],
      approvedIds: (a.data ?? []).map((p) => p.id),
    };
  });
export const setVehiclePublication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(publicationSchema)
  .handler(async ({ context, data }) => {
    const r = await context.supabase.rpc("set_vehicle_publication", {
      p_vehicle: data.vehicle,
      p_publish: data.publish,
      p_photo_ids: data.photoIds,
    });
    if (r.error)
      throw new Error(
        "Publication could not be changed. Check your Fleet Manager access, vehicle eligibility and selected photos.",
      );
    return { ok: true };
  });
