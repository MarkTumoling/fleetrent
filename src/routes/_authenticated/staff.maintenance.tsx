import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/maintenance")({
  head: () => ({
    meta: [
      { title: "Maintenance \u00b7 FleetRent" },
      { name: "description", content: "Service schedules and work orders." },
      { property: "og:title", content: "Maintenance \u00b7 FleetRent" },
      { property: "og:description", content: "Service schedules and work orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Maintenance" description="Service schedules and work orders." kind="list" columns={["Work order", "Vehicle", "Scheduled", "Mechanic", "Status"]} statuses={["pending", "active", "completed", "cancelled"]} />,
});
