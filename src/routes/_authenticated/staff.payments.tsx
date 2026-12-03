import { createFileRoute } from "@tanstack/react-router";
import { OperationsRoute } from "@/components/common/OperationsPage";

export const Route = createFileRoute("/_authenticated/staff/payments")({
  head: () => ({
    meta: [
      { title: "Payments \u00b7 FleetRent" },
      { name: "description", content: "Payments received and pending." },
      { property: "og:title", content: "Payments \u00b7 FleetRent" },
      { property: "og:description", content: "Payments received and pending." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <OperationsRoute kind="payments" description="Payments received and pending." />,
});
