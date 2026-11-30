import { createFileRoute } from "@tanstack/react-router";
import { ForbiddenContent } from "@/components/common/Forbidden";

export const Route = createFileRoute("/403")({
  head: () => ({ meta: [{ title: "Access denied · FleetRent" }, { name: "description", content: "Your FleetRent role does not allow this page." }, { property: "og:title", content: "Access denied · FleetRent" }, { property: "og:description", content: "Your FleetRent role does not allow this page." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: () => <div className="min-h-screen px-4"><ForbiddenContent /></div>,
});
