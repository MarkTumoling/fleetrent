import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export const Route = createFileRoute("/_authenticated/staff/users")({
  head: () => ({
    meta: [
      { title: "Users & Roles \u00b7 FleetRent" },
      { name: "description", content: "Manage staff accounts and roles." },
      { property: "og:title", content: "Users & Roles \u00b7 FleetRent" },
      { property: "og:description", content: "Manage staff accounts and roles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PlaceholderPage title="Users & Roles" description="Manage staff accounts and roles." kind="list" columns={["Name", "Email", "Role", "Status"]} statuses={["active", "unavailable"]} />,
});
