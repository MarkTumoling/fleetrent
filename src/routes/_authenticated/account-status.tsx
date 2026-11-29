import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accessQueryOptions } from "@/services/access-query";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/layouts/Brand";
import { useSignOut } from "@/components/common/useSignOut";
export const Route = createFileRoute("/_authenticated/account-status")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accessQueryOptions),
  head: () => ({ meta: [{ title: "Account status · FleetRent" }, { name: "description", content: "Your FleetRent account approval and access status." }, { property: "og:title", content: "Account status · FleetRent" }, { property: "og:description", content: "Your FleetRent account approval and access status." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AccountStatus,
});
function AccountStatus() {
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const signOut = useSignOut();
  return <main className="min-h-screen bg-background px-4 py-8"><section className="mx-auto max-w-lg space-y-6"><Brand /><h1 className="text-2xl font-semibold">{access.profile.full_name}</h1><p className="capitalize text-muted-foreground">Account status: {access.profile.status}</p>{access.profile.status !== "active" ? <p className="text-sm text-muted-foreground">Your account needs administrator approval before you can access rentals or staff pages.</p> : <div className="flex flex-wrap gap-3">{access.roles.some(role => role !== "customer") && <Button asChild><Link to="/staff">Staff console</Link></Button>}{access.roles.includes("customer") && <Button asChild variant="outline"><Link to="/portal">My rentals</Link></Button>}</div>}<Button variant="outline" onClick={() => void signOut()}>Sign out</Button></section></main>;
}