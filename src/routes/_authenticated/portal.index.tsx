import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/portal/")({
  head: () => ({
    meta: [
      { title: "My account \u00b7 FleetRent" },
      { name: "description", content: "Your upcoming and active rentals." },
      { property: "og:title", content: "My account \u00b7 FleetRent" },
      { property: "og:description", content: "Your upcoming and active rentals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="My account" description="Your upcoming and active rentals." kind="dashboard" kpis={["Upcoming bookings", "Active rentals", "Outstanding balance", "Completed trips"]} />,
});
