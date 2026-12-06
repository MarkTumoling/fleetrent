import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage, StaffModuleError } from "@/components/common/StaffModules";
import { settingsQueryOptions } from "@/services/staff-query";
import { validateStaffSearch } from "@/lib/staff-modules";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/_authenticated/staff/settings")({
  validateSearch: validateStaffSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQueryOptions),
  pendingComponent: () => <LoadingSkeleton rows={6} />,
  errorComponent: StaffModuleError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Settings \u00b7 FleetRent" },
      { name: "description", content: "Business rules and preferences." },
      { property: "og:title", content: "Settings \u00b7 FleetRent" },
      { property: "og:description", content: "Business rules and preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});
