import { createFileRoute, redirect } from "@tanstack/react-router";
import { StaffLayout } from "@/components/layouts/StaffLayout";
import { accessQueryOptions } from "@/services/access-query";
import { canAccessAny } from "@/lib/permissions";
export const Route = createFileRoute("/_authenticated/staff")({
  beforeLoad: async ({ context, location }) => {
    const access = await context.queryClient.fetchQuery(accessQueryOptions);
    if (access.profile.status !== "active") throw redirect({ to: "/account-status" });
    if (!canAccessAny(access.roles, location.pathname)) throw redirect({ to: "/403" });
  },
  component: StaffLayout,
});
