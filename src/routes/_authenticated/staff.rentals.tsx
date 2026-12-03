import { createFileRoute } from "@tanstack/react-router";
import { OperationsRoute } from "@/components/common/OperationsPage";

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
  component: () => <OperationsRoute kind="rentals" description="Vehicles currently out and returns." />,
});
