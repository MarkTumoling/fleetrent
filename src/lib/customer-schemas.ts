import { z } from "zod";
export const catalogSchema = z.object({
  search: z.string().trim().max(100).default(""),
  category: z.string().max(40).default(""),
  transmission: z.string().max(30).default(""),
  fuel: z.string().max(30).default(""),
  seats: z.coerce.number().int().min(0).max(50).default(0),
  minPrice: z.coerce.number().min(0).max(99999999).default(0),
  maxPrice: z.coerce.number().min(0).max(99999999).default(0),
  sort: z.enum(["name", "price_asc", "price_desc", "seats"]).default("name"),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
export type CatalogSearch = z.infer<typeof catalogSchema>;
export const customerListSchema = z.object({
  search: z.string().trim().max(100).default(""),
  status: z.string().max(40).default(""),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  sort: z.enum(["newest", "oldest"]).default("newest"),
});
export type CustomerSearch = z.infer<typeof customerListSchema>;
export const reservationInputSchema = z
  .object({
    vehicle: z.uuid(),
    pickup: z.iso.datetime({ offset: true }),
    returnAt: z.iso.datetime({ offset: true }),
    notes: z.string().trim().max(2000).default(""),
  })
  .refine((v) => new Date(v.returnAt) > new Date(v.pickup), {
    message: "Return must be after pickup.",
    path: ["returnAt"],
  });
export function manilaInputToISO(value: string) {
  return new Date(`${value}:00+08:00`).toISOString();
}
export const pageMeta = (title: string, description: string) => ({
  meta: [
    { title: `${title} · FleetRent` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · FleetRent` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
