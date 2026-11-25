import { createFileRoute } from "@tanstack/react-router";
import { NotFoundContent } from "@/components/common/NotFound";

export const Route = createFileRoute("/404")({
  head: () => ({ meta: [{ title: "Page not found · FleetRent" }, { name: "robots", content: "noindex" }] }),
  component: NotFoundContent,
});
