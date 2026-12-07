import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { catalogSchema, type CatalogSearch } from "@/lib/customer-schemas";
import { publicVehicleSchema } from "@/lib/public-catalog";
type Client = SupabaseClient<Database>;
const columns =
  "id,brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,status,primary_image_path" as const;
function imageUrl(path: string | null) {
  if (!path) return null;
  const base = import.meta.env["VITE_SUPABASE_URL"];
  return `${base}/storage/v1/object/public/vehicle-images/${path.split("/").map(encodeURIComponent).join("/")}`;
}
function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The vehicle catalog is temporarily unavailable.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
async function catalog(db: Client, data: CatalogSearch, publicRead: boolean) {
  let q = db.from("vehicles").select(columns, { count: "exact" }).neq("status", "retired");
  const term = data.search.replace(/[,()*%_\\:."']/g, " ").trim();
  if (term) q = q.or(`brand.ilike.*${term}*,model.ilike.*${term}*`);
  if (data.category) q = q.eq("vehicle_type", data.category);
  if (data.transmission) q = q.eq("transmission", data.transmission);
  if (data.fuel) q = q.eq("fuel_type", data.fuel);
  if (data.seats) q = q.gte("seating_capacity", data.seats);
  if (data.maxPrice) q = q.lte("daily_rate", data.maxPrice);
  q = data.sort.startsWith("price")
    ? q.order("daily_rate", { ascending: data.sort === "price_asc" })
    : data.sort === "seats"
      ? q.order("seating_capacity", { ascending: false })
      : q.order("brand").order("model");
  const r = await q.order("id").range((data.page - 1) * 12, data.page * 12 - 1);
  if (r.error) {
    if (publicRead && r.error.code === "42501") return { rows: [], total: 0, restricted: true };
    throw new Error("Vehicle information could not be loaded. Please try again.");
  }
  return {
    rows: (r.data ?? []).map((v) => ({ ...v, image: imageUrl(v.primary_image_path) })),
    total: r.count ?? 0,
    restricted: false,
  };
}
const publicColumns =
  "id,brand,model,year,vehicle_type,transmission,fuel_type,seating_capacity,daily_rate,availability_label" as const;
async function publishedCatalog(data: CatalogSearch) {
  setResponseHeader("Cache-Control", "no-store");
  const db = publicClient();
  let q = db
    .from("public_vehicle_catalog")
    .select(publicColumns, { count: "exact" })
    .eq("is_published", true);
  const term = data.search.replace(/[,()*%_\\:."']/g, " ").trim();
  if (term) q = q.or(`brand.ilike.*${term}*,model.ilike.*${term}*`);
  if (data.category) q = q.eq("vehicle_type", data.category);
  if (data.transmission) q = q.eq("transmission", data.transmission);
  if (data.fuel) q = q.eq("fuel_type", data.fuel);
  if (data.seats) q = q.gte("seating_capacity", data.seats);
  if (data.maxPrice) q = q.lte("daily_rate", data.maxPrice);
  q = data.sort.startsWith("price")
    ? q.order("daily_rate", { ascending: data.sort === "price_asc" })
    : data.sort === "seats"
      ? q.order("seating_capacity", { ascending: false })
      : q.order("brand").order("model");
  const r = await q.order("id").range((data.page - 1) * 12, data.page * 12 - 1);
  if (r.error) throw new Error("The public vehicle catalog could not be loaded. Please try again.");
  const ids = (r.data ?? []).map((v) => v.id);
  const photos = ids.length
    ? await db
        .from("public_vehicle_catalog_photos")
        .select("catalog_id,storage_path,sort_order")
        .in("catalog_id", ids)
        .order("sort_order")
        .order("id")
        .limit(360)
    : { data: [], error: null };
  if (photos.error) throw new Error("Approved vehicle photos could not be loaded.");
  return {
    rows: (r.data ?? []).map((v) =>
      publicVehicleSchema.parse({
        id: v.id,
        brand: v.brand,
        model: v.model,
        year: v.year,
        vehicle_type: v.vehicle_type,
        transmission: v.transmission,
        fuel_type: v.fuel_type,
        seating_capacity: v.seating_capacity,
        daily_rate: v.daily_rate,
        status: v.availability_label,
        image: imageUrl(photos.data?.find((p) => p.catalog_id === v.id)?.storage_path ?? null),
      }),
    ),
    total: r.count ?? 0,
    restricted: false,
  };
}
export const getPublicCatalog = createServerFn({ method: "GET" })
  .inputValidator(catalogSchema)
  .handler(({ data }) => publishedCatalog(data));
export const getCustomerCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(catalogSchema)
  .handler(({ data, context }) => catalog(context.supabase, data, false));
async function vehicle(db: Client, id: string, publicRead: boolean) {
  const r = await db
    .from("vehicles")
    .select(columns)
    .eq("id", id)
    .neq("status", "retired")
    .maybeSingle();
  if (r.error) {
    if (publicRead && r.error.code === "42501")
      return { vehicle: null, images: [], restricted: true };
    throw new Error("Vehicle information could not be loaded.");
  }
  if (!r.data) return { vehicle: null, images: [], restricted: false };
  const photos = await db
    .from("vehicle_images")
    .select("id,storage_path,caption")
    .eq("vehicle_id", id)
    .order("sort_order")
    .limit(30);
  if (photos.error) throw new Error("Vehicle photos could not be loaded.");
  return {
    vehicle: { ...r.data, image: imageUrl(r.data.primary_image_path) },
    images: (photos.data ?? []).map((p) => ({
      id: p.id,
      url: imageUrl(p.storage_path),
      caption: p.caption,
    })),
    restricted: false,
  };
}
export const getPublicVehicle = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const db = publicClient();
    const r = await db
      .from("public_vehicle_catalog")
      .select(publicColumns)
      .eq("id", data.id)
      .eq("is_published", true)
      .maybeSingle();
    if (r.error) throw new Error("Public vehicle information could not be loaded.");
    if (!r.data) return { vehicle: null, images: [], restricted: false };
    const photos = await db
      .from("public_vehicle_catalog_photos")
      .select("id,storage_path,caption")
      .eq("catalog_id", data.id)
      .order("sort_order")
      .order("id")
      .limit(30);
    if (photos.error) throw new Error("Approved vehicle photos could not be loaded.");
    const v = r.data;
    return {
      vehicle: publicVehicleSchema.parse({
        id: v.id,
        brand: v.brand,
        model: v.model,
        year: v.year,
        vehicle_type: v.vehicle_type,
        transmission: v.transmission,
        fuel_type: v.fuel_type,
        seating_capacity: v.seating_capacity,
        daily_rate: v.daily_rate,
        status: v.availability_label,
        image: imageUrl(photos.data?.[0]?.storage_path ?? null),
      }),
      images: (photos.data ?? []).map((p) => ({
        id: p.id,
        url: imageUrl(p.storage_path),
        caption: p.caption,
      })),
      restricted: false,
    };
  });
export const getCustomerVehicle = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(({ data, context }) => vehicle(context.supabase, data.id, false));
