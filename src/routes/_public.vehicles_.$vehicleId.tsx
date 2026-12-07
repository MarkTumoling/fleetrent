import { createFileRoute } from "@tanstack/react-router";
import { VehiclePage, CustomerPageError } from "@/components/common/CatalogPages";
import { vehicleOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_public/vehicles_/$vehicleId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(vehicleOptions(params.vehicleId)),
  head: ({ loaderData }) =>
    pageMeta(
      loaderData?.vehicle
        ? `${loaderData.vehicle.brand} ${loaderData.vehicle.model}`
        : "Vehicle details",
      "Explore vehicle specifications, photos and rental availability with FleetRent.",
    ),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  const { vehicleId } = Route.useParams();
  return <VehiclePage id={vehicleId} />;
}
