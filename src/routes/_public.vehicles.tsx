import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_public/vehicles")({
  head: () => ({
    meta: [
      { title: "Vehicles \u00b7 FleetRent" },
      { name: "description", content: "Browse our fleet." },
      { property: "og:title", content: "Vehicles \u00b7 FleetRent" },
      { property: "og:description", content: "Browse our fleet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Vehicles" description="Browse our fleet." kind="list" columns={["Vehicle", "Type", "Daily rate", "Status"]} statuses={["available", "rented", "maintenance", "unavailable"]} />,
});
