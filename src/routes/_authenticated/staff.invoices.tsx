import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { operationSearchSchema } from "@/lib/schemas";
import { pageMeta } from "@/lib/customer-schemas";
import { operationsQueryOptions } from "@/services/operations-query";
import { OperationsRoute } from "@/components/common/OperationsPage";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/staff/invoices")({
  validateSearch: zodValidator(operationSearchSchema), loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(operationsQueryOptions("invoices", deps)),
  head: () => pageMeta("Staff invoices", "FleetRent invoice charges, balances, recorded payments and approved discounts."),
  pendingComponent: LoadingSkeleton, errorComponent: CustomerPageError, notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() { const search=Route.useSearch(); const navigate=Route.useNavigate(); return <OperationsRoute kind="invoices" description="Invoice balances and recorded payments." search={search} onChange={patch=>void navigate({search:prev=>({...prev,...patch})})}/>; }
