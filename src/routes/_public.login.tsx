import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/common/AuthForm";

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
  component: AuthForm,
});
