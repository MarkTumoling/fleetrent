import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/reservations")({
  head: () => ({
    meta: [
      { title: "Reservations \u00b7 FleetRent" },
      { name: "description", content: "Review and approve booking requests." },
      { property: "og:title", content: "Reservations \u00b7 FleetRent" },
      { property: "og:description", content: "Review and approve booking requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Reservations" description="Review and approve booking requests." kind="list" columns={["Reference", "Customer", "Vehicle", "Pick-up", "Return", "Status"]} statuses={["pending", "approved", "rejected", "cancelled"]} />,
});
