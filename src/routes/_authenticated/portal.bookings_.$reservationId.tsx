import { createFileRoute } from "@tanstack/react-router";
import { CustomerReservation } from "@/components/common/CustomerPages";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { reservationOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/portal/bookings_/$reservationId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(reservationOptions(params.reservationId)),
  head: () =>
    pageMeta("Reservation details", "Your FleetRent reservation details and approval status."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  return <CustomerReservation id={Route.useParams().reservationId} />;
}
