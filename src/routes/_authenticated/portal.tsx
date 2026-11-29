import { createFileRoute, redirect } from "@tanstack/react-router";
import { PortalLayout } from "@/components/layouts/PortalLayout";
import { accessQueryOptions } from "@/services/access-query";
export const Route = createFileRoute("/_authenticated/portal")({
  beforeLoad: async ({ context }) => {
    const access = await context.queryClient.fetchQuery(accessQueryOptions);
    if (access.profile.status !== "active") throw redirect({ to: "/account-status" });
    if (!access.roles.includes("customer")) throw redirect({ to: "/403" });
  },
  component: PortalLayout,
});
