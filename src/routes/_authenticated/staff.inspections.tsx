import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/inspections")({
  head: () => ({
    meta: [
      { title: "Inspections \u00b7 FleetRent" },
      { name: "description", content: "Pick-up and return vehicle checks." },
      { property: "og:title", content: "Inspections \u00b7 FleetRent" },
      { property: "og:description", content: "Pick-up and return vehicle checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Inspections" description="Pick-up and return vehicle checks." kind="list" columns={["Vehicle", "Type", "Inspector", "Date", "Status"]} statuses={["pending", "completed"]} />,
});
