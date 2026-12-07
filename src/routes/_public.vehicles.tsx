import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { CatalogPage, CustomerPageError } from "@/components/common/CatalogPages";
import { catalogOptions } from "@/services/customer-query";
import { catalogSchema, pageMeta } from "@/lib/customer-schemas";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_public/vehicles")({
  validateSearch: zodValidator(catalogSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(catalogOptions(deps)),
  head: () =>
    pageMeta(
      "Vehicle catalog",
      "Find your next FleetRent vehicle. Compare specifications, availability and daily rental rates.",
    ),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <CatalogPage
      search={search}
      onChange={(patch) => void navigate({ search: (prev) => ({ ...prev, ...patch }) })}
    />
  );
}
