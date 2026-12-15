import hero from "@/assets/fleet-road-trip.jpg";
import { createFileRoute } from "@tanstack/react-router";
import { FuturisticHomepage } from "@/components/common/FuturisticHomepage";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { catalogOptions } from "@/services/customer-query";
import { catalogSchema, pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_public/")({
  head: () => ({ meta: [...pageMeta("FleetRent — Vehicle rentals", "Find your next ride with FleetRent. Browse published vehicles, request reservations and manage your rentals.").meta,
    { property: "og:image", content: hero }, { name: "twitter:image", content: hero } ] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(catalogOptions(catalogSchema.parse({}))),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: FuturisticHomepage,
});
