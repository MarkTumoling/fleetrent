import { createFileRoute } from "@tanstack/react-router";
import { CustomerProfile } from "@/components/common/CustomerPages";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { profileOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/portal/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileOptions),
  head: () => pageMeta("Customer profile", "Your personal details and customer verification."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: CustomerProfile,
});
