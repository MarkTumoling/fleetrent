import { createFileRoute } from "@tanstack/react-router";
import { UsersPage, StaffModuleError } from "@/components/common/StaffModules";
import { usersQueryOptions } from "@/services/staff-query";
import { validateStaffSearch, userInput } from "@/lib/staff-modules";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/_authenticated/staff/users")({
  validateSearch: validateStaffSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(usersQueryOptions(userInput(deps))),
  pendingComponent: () => <LoadingSkeleton rows={6} />,
  errorComponent: StaffModuleError,
  notFoundComponent: NotFoundContent,
  head: () => ({
    meta: [
      { title: "Users & Roles \u00b7 FleetRent" },
      { name: "description", content: "Manage staff accounts and roles." },
      { property: "og:title", content: "Users & Roles \u00b7 FleetRent" },
      { property: "og:description", content: "Manage staff accounts and roles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsersPage,
});
