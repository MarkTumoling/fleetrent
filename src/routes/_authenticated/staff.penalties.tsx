import { createFileRoute } from "@tanstack/react-router";
import { OperationsRoute } from "@/components/common/OperationsPage";

export const Route = createFileRoute("/_authenticated/staff/penalties")({
  head: () => ({
    meta: [
      { title: "Penalties \u00b7 FleetRent" },
      { name: "description", content: "Late returns, damage and other charges." },
      { property: "og:title", content: "Penalties \u00b7 FleetRent" },
      { property: "og:description", content: "Late returns, damage and other charges." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <OperationsRoute kind="penalties" description="Late returns, damage and other charges." />,
});
