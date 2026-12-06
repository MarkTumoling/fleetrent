import { createFileRoute } from "@tanstack/react-router";
import { CustomersPage, StaffModuleError } from "@/components/common/StaffModules";
import { customersQueryOptions } from "@/services/staff-query";
import { validateStaffSearch, customerInput } from "@/lib/staff-modules";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/_authenticated/staff/customers")({
  validateSearch: validateStaffSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(customersQueryOptions(customerInput(deps))),
  pendingComponent: () => <LoadingSkeleton rows={6} />,
  errorComponent: StaffModuleError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Customers \u00b7 FleetRent" },
      { name: "description", content: "Customer records and verification." },
      { property: "og:title", content: "Customers \u00b7 FleetRent" },
      { property: "og:description", content: "Customer records and verification." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomersPage,
});
