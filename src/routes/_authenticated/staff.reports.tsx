import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/reports")({
  head: () => ({
    meta: [
      { title: "Reports \u00b7 FleetRent" },
      { name: "description", content: "Revenue, utilisation and fleet performance." },
      { property: "og:title", content: "Reports \u00b7 FleetRent" },
      { property: "og:description", content: "Revenue, utilisation and fleet performance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Reports" description="Revenue, utilisation and fleet performance." kind="dashboard" kpis={["Revenue", "Utilisation", "Avg. rental length", "Overdue rate"]} />,
});
