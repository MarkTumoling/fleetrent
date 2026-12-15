import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accessQueryOptions } from "@/services/access-query";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/layouts/Brand";
import { useSignOut } from "@/components/common/useSignOut";

export const Route = createFileRoute("/_authenticated/account-status")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accessQueryOptions),
  head: () => ({
    meta: [
      { title: "Account status · FleetRent" },
      { name: "description", content: "Your FleetRent account approval and access status." },
      { property: "og:title", content: "Account status · FleetRent" },
      { property: "og:description", content: "Your FleetRent account approval and access status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountStatus,
});

function AccountStatus() {
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const signOut = useSignOut();
  const isActive = access.profile.status === "active";

  return (
    <main className="fr-account-access-page">
      <div className="fr-account-access-orbit fr-account-access-orbit-one" aria-hidden="true" />
      <div className="fr-account-access-orbit fr-account-access-orbit-two" aria-hidden="true" />
      <section className="fr-account-access-card">
        <div className="fr-account-access-brand"><Brand /></div>
        <div className="fr-account-access-intro">
          <span className="fr-account-access-eyebrow">FLEETRENT ACCOUNT CENTER</span>
          <h1>{access.profile.full_name}</h1>
          <p>Welcome back. Your account is ready for the next step.</p>
        </div>
        <div className={`fr-account-access-status ${isActive ? "is-active" : "is-pending"}`}>
          <span className="fr-account-access-status-dot" />
          <span>Account Status</span>
          <strong>{access.profile.status}</strong>
        </div>
        { !isActive ? (
          <div className="fr-account-access-notice">
            <strong>Access is awaiting approval</strong>
            <p>Your account needs administrator approval before you can access rentals or staff pages.</p>
          </div>
        ) : (
          <div className="fr-account-access-actions">
            <div className="fr-account-access-actions-heading">
              <span>YOUR WORKSPACE</span>
              <p>Select where you want to continue.</p>
            </div>
            {access.roles.some((role) => role !== "customer") && (
              <Button asChild className="fr-account-access-primary">
                <Link to="/staff"><span>Staff Console</span><span aria-hidden="true">↗</span></Link>
              </Button>
            )}
            {access.roles.includes("customer") && (
              <Button asChild variant="outline" className="fr-account-access-secondary">
                <Link to="/portal"><span>Customer Dashboard</span><span aria-hidden="true">↗</span></Link>
              </Button>
            )}
          </div>
        )}
        <div className="fr-account-access-footer">
          <span>Secure access · FleetRent</span>
          <Button variant="outline" onClick={() => void signOut()} className="fr-account-access-signout">Sign out</Button>
        </div>
      </section>
      <p className="fr-account-access-caption">PREMIUM FLEET MANAGEMENT EXPERIENCE</p>
    </main>
  );
}
