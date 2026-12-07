import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { CustomerInvoice } from "@/components/common/CustomerPages";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { invoiceOptions } from "@/services/customer-query";
import { pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/portal/payments_/$invoiceId")({
  validateSearch: zodValidator(
    z.object({ page: z.coerce.number().int().min(1).max(100000).default(1) }),
  ),
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) =>
    context.queryClient.ensureQueryData(invoiceOptions(params.invoiceId, deps.page)),
  head: () => pageMeta("Invoice details", "Your FleetRent invoice items and recorded payments."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  return <CustomerInvoice id={Route.useParams().invoiceId} page={Route.useSearch().page} />;
}
