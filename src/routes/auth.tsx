import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/common/AuthForm";
import { Brand } from "@/components/layouts/Brand";
import { safeDestination } from "@/lib/auth-schemas";
export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => { const redirect = safeDestination(search["redirect"]); return redirect ? { redirect } : {}; },
  head: () => ({ meta: [{ title: "Account sign-in · FleetRent" }, { name: "description", content: "Sign in securely to your FleetRent account." }, { property: "og:title", content: "Account sign-in · FleetRent" }, { property: "og:description", content: "Sign in securely to your FleetRent account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});
function AuthPage() { const search = Route.useSearch(); return <main className="fr-auth-page min-h-screen bg-background px-4 py-8"><div className="mx-auto max-w-md"><Brand /><AuthForm redirect={search.redirect} /></div></main>; }