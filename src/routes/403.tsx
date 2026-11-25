import { createFileRoute } from "@tanstack/react-router";
import { ForbiddenContent } from "@/components/common/Forbidden";

export const Route = createFileRoute("/403")({
  head: () => ({ meta: [{ title: "Access denied · FleetRent" }, { name: "robots", content: "noindex" }] }),
  component: () => <div className="min-h-screen px-4"><ForbiddenContent /></div>,
});
