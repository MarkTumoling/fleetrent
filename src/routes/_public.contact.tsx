import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_public/contact")({
  head: () => ({
    meta: [
      { title: "Contact \u00b7 FleetRent" },
      { name: "description", content: "Get in touch with our rental desk." },
      { property: "og:title", content: "Contact \u00b7 FleetRent" },
      { property: "og:description", content: "Get in touch with our rental desk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Contact" description="Get in touch with our rental desk." kind="simple" />,
});
