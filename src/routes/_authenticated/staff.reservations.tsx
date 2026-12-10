import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { operationSearchSchema } from "@/lib/schemas";
import { operationsQueryOptions } from "@/services/operations-query";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
import { OperationsRoute } from "@/components/common/OperationsPage";

export const Route = createFileRoute("/_authenticated/staff/reservations")({
  validateSearch: zodValidator(operationSearchSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(operationsQueryOptions("reservations", deps)),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Reservations \u00b7 FleetRent" },
      { name: "description", content: "Review and approve booking requests." },
      { property: "og:title", content: "Reservations \u00b7 FleetRent" },
      { property: "og:description", content: "Review and approve booking requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() { const search = Route.useSearch(); const navigate = Route.useNavigate(); return <OperationsRoute kind="reservations" description="Review and approve booking requests." search={search} onChange={patch => void navigate({ search: prev => ({ ...prev, ...patch }) })} />; }
