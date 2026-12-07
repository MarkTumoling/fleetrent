import { createFileRoute } from "@tanstack/react-router";
import { CustomerOverview } from "@/components/common/CustomerPages";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { overviewOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/portal/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewOptions),
  head: () => pageMeta("My account", "Your upcoming reservations and active rentals."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: CustomerOverview,
});
