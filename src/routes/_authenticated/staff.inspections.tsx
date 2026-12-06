import { createFileRoute } from "@tanstack/react-router";
import { InspectionsPage, StaffModuleError } from "@/components/common/StaffModules";
import { inspectionsQueryOptions } from "@/services/staff-query";
import { validateStaffSearch, inspectionInput } from "@/lib/staff-modules";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/_authenticated/staff/inspections")({
  validateSearch: validateStaffSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(inspectionsQueryOptions(inspectionInput(deps))),
  pendingComponent: () => <LoadingSkeleton rows={6} />,
  errorComponent: StaffModuleError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Inspections \u00b7 FleetRent" },
      { name: "description", content: "Pick-up and return vehicle checks." },
      { property: "og:title", content: "Inspections \u00b7 FleetRent" },
      { property: "og:description", content: "Pick-up and return vehicle checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InspectionsPage,
});
