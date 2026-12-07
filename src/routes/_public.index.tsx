import { createFileRoute } from "@tanstack/react-router";
import { Homepage, CustomerPageError } from "@/components/common/CatalogPages";
import { catalogOptions } from "@/services/customer-query";
import { catalogSchema, pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_public/")({
  head: () =>
    pageMeta(
      "FleetRent — Vehicle rentals",
      "Find your next ride with FleetRent. Browse vehicles, request reservations and manage your rentals.",
    ),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(catalogOptions(catalogSchema.parse({}))),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Homepage,
});
