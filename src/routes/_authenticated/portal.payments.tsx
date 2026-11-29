import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/portal/payments")({
  head: () => ({
    meta: [
      { title: "Payments \u00b7 FleetRent" },
      { name: "description", content: "Your payment history and receipts." },
      { property: "og:title", content: "Payments \u00b7 FleetRent" },
      { property: "og:description", content: "Your payment history and receipts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Payments" description="Your payment history and receipts." kind="list" columns={["Reference", "Date", "Amount", "Status"]} statuses={["pending", "completed", "cancelled"]} />,
});
