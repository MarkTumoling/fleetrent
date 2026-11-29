import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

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
  component: () => <PlaceholderPage title="Penalties" description="Late returns, damage and other charges." kind="list" columns={["Rental", "Type", "Amount", "Status"]} statuses={["pending", "completed", "cancelled"]} />,
});
