import { createFileRoute } from "@tanstack/react-router";
import { VehiclePage, CustomerPageError } from "@/components/common/CatalogPages";
import { vehicleOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_public/vehicles_/$vehicleId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(vehicleOptions(params.vehicleId)),
  head: ({ loaderData }) => {
    const vehicle = loaderData?.vehicle;
    const metadata = pageMeta(vehicle ? `${vehicle.brand} ${vehicle.model}` : "Vehicle details", "Explore vehicle specifications, approved photos and rental availability with FleetRent.");
    return { meta: [...metadata.meta, ...(vehicle?.image?.startsWith("https://") ? [{ property: "og:image", content: vehicle.image }, { name: "twitter:image", content: vehicle.image }] : [])] };
  },
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  const { vehicleId } = Route.useParams();
  return <VehiclePage id={vehicleId} />;
}
