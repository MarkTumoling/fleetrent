import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/portal/bookings")({
  head: () => ({
    meta: [
      { title: "My bookings \u00b7 FleetRent" },
      { name: "description", content: "Track your reservations and rentals." },
      { property: "og:title", content: "My bookings \u00b7 FleetRent" },
      { property: "og:description", content: "Track your reservations and rentals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="My bookings" description="Track your reservations and rentals." kind="list" columns={["Reference", "Vehicle", "Pick-up", "Return", "Status"]} statuses={["pending", "approved", "rejected", "cancelled", "active", "completed"]} />,
});
