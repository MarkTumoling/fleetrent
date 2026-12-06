import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage, StaffModuleError } from "@/components/common/StaffModules";
import { reportsQueryOptions } from "@/services/staff-query";
import { validateStaffSearch } from "@/lib/staff-modules";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/_authenticated/staff/reports")({
  validateSearch: validateStaffSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context }) => context.queryClient.ensureQueryData(reportsQueryOptions),
  pendingComponent: () => <LoadingSkeleton rows={6} />,
  errorComponent: StaffModuleError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Reports \u00b7 FleetRent" },
      { name: "description", content: "Revenue, utilisation and fleet performance." },
      { property: "og:title", content: "Reports \u00b7 FleetRent" },
      { property: "og:description", content: "Revenue, utilisation and fleet performance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportsPage,
});
