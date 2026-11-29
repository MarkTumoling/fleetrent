import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/fleet")({
  head: () => ({
    meta: [
      { title: "Fleet \u00b7 FleetRent" },
      { name: "description", content: "All vehicles and their availability." },
      { property: "og:title", content: "Fleet \u00b7 FleetRent" },
      { property: "og:description", content: "All vehicles and their availability." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Fleet" description="All vehicles and their availability." kind="list" columns={["Plate", "Vehicle", "Type", "Daily rate", "Status"]} statuses={["available", "rented", "maintenance", "unavailable"]} />,
});
