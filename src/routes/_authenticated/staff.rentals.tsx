import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/rentals")({
  head: () => ({
    meta: [
      { title: "Rentals \u00b7 FleetRent" },
      { name: "description", content: "Vehicles currently out and returns." },
      { property: "og:title", content: "Rentals \u00b7 FleetRent" },
      { property: "og:description", content: "Vehicles currently out and returns." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Rentals" description="Vehicles currently out and returns." kind="list" columns={["Reference", "Customer", "Vehicle", "Due", "Status"]} statuses={["active", "overdue", "returned", "completed"]} />,
});
