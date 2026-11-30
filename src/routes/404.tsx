import { createFileRoute } from "@tanstack/react-router";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/404")({
  head: () => ({ meta: [{ title: "Page not found · FleetRent" }, { name: "description", content: "The requested FleetRent page could not be found." }, { property: "og:title", content: "Page not found · FleetRent" }, { property: "og:description", content: "The requested FleetRent page could not be found." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: NotFoundContent,
});
