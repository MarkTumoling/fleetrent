import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/portal/profile")({
  head: () => ({
    meta: [
      { title: "Profile \u00b7 FleetRent" },
      { name: "description", content: "Your personal details and documents." },
      { property: "og:title", content: "Profile \u00b7 FleetRent" },
      { property: "og:description", content: "Your personal details and documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Profile" description="Your personal details and documents." kind="simple" />,
});
