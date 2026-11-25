import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_public/")({
  head: () => ({
    meta: [
      { title: "FleetRent \u2014 Vehicle Rental & Fleet Management" },
      { name: "description", content: "Browse available vehicles and book online." },
      { property: "og:title", content: "FleetRent \u2014 Vehicle Rental & Fleet Management" },
      { property: "og:description", content: "Browse available vehicles and book online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Vehicle rentals made simple" description="Browse available vehicles and book online." kind="simple" />,
});
