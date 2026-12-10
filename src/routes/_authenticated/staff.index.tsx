import { createFileRoute } from "@tanstack/react-router";
import { StaffDashboard } from "@/components/common/StaffDashboard";
import { dashboardOptions } from "@/services/workspace-query";
import { pageMeta } from "@/lib/customer-schemas";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/staff/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardOptions),
  head: () => pageMeta("Staff dashboard", "FleetRent operational overview for your authorized staff roles."),
  pendingComponent: LoadingSkeleton, errorComponent: CustomerPageError, notFoundComponent: NotFoundContent,
  component: StaffDashboard,
});
