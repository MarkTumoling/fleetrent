import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/")({
  head: () => ({
    meta: [
      { title: "Dashboard \u00b7 FleetRent" },
      { name: "description", content: "Operational overview." },
      { property: "og:title", content: "Dashboard \u00b7 FleetRent" },
      { property: "og:description", content: "Operational overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Dashboard" description="Operational overview." kind="dashboard" kpis={["Active rentals", "Pending reservations", "Vehicles available", "Revenue this month"]} />,
});
