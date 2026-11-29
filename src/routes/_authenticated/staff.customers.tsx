import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/customers")({
  head: () => ({
    meta: [
      { title: "Customers \u00b7 FleetRent" },
      { name: "description", content: "Customer records and verification." },
      { property: "og:title", content: "Customers \u00b7 FleetRent" },
      { property: "og:description", content: "Customer records and verification." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Customers" description="Customer records and verification." kind="list" columns={["Name", "Email", "Phone", "Joined"]} />,
});
