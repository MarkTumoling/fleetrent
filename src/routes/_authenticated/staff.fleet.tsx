import { createFileRoute } from "@tanstack/react-router";
import { OperationsRoute } from "@/components/common/OperationsPage";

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
  component: () => <OperationsRoute kind="fleet" description="All vehicles and their availability." />,
});
