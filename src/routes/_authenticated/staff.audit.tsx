import { createFileRoute } from "@tanstack/react-router";
import { OperationsRoute } from "@/components/common/OperationsPage";

export const Route = createFileRoute("/_authenticated/staff/audit")({
  head: () => ({
    meta: [
      { title: "Audit Log \u00b7 FleetRent" },
      { name: "description", content: "Every important change, recorded." },
      { property: "og:title", content: "Audit Log \u00b7 FleetRent" },
      { property: "og:description", content: "Every important change, recorded." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <OperationsRoute kind="audit" description="Every important change, recorded." />,
});
