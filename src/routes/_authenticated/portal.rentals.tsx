import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { CustomerRentals } from "@/components/common/CustomerPages";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { rentalsOptions } from "@/services/customer-query";
import { customerListSchema, pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/portal/rentals")({
  validateSearch: zodValidator(customerListSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(rentalsOptions(deps)),
  head: () => pageMeta("Rental history", "Review your FleetRent rentals and account records."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <CustomerRentals
      search={search}
      onChange={(patch) => void navigate({ search: (prev) => ({ ...prev, ...patch }) })}
    />
  );
}
