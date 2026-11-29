import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/settings")({
  head: () => ({
    meta: [
      { title: "Settings \u00b7 FleetRent" },
      { name: "description", content: "Business rules and preferences." },
      { property: "og:title", content: "Settings \u00b7 FleetRent" },
      { property: "og:description", content: "Business rules and preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Settings" description="Business rules and preferences." kind="simple" />,
});
