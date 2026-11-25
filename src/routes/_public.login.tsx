import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_public/login")({
  head: () => ({
    meta: [
      { title: "Sign in \u00b7 FleetRent" },
      { name: "description", content: "Access your bookings or the staff console." },
      { property: "og:title", content: "Sign in \u00b7 FleetRent" },
      { property: "og:description", content: "Access your bookings or the staff console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Sign in" description="Access your bookings or the staff console." kind="simple" />,
});
