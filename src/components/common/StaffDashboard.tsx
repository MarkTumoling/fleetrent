import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Activity } from "lucide-react";
import { dashboardOptions } from "@/services/workspace-query";
import { accessQueryOptions } from "@/services/access-query";
import { navForRoles, ROLE_LABELS } from "@/lib/permissions";
import { PageHeader } from "./PageHeader";
import { KpiCard } from "./KpiCard";
export function StaffDashboard() {
  const { data } = useSuspenseQuery(dashboardOptions);
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  return <div className="fr-dashboard"><PageHeader title={`Welcome, ${access.profile.full_name}`} description={access.roles.map(r => ROLE_LABELS[r]).join(" · ")} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.cards.map(card => <Link key={card.label} to={card.to} className="min-w-0 transition-opacity hover:opacity-80"><KpiCard label={card.label} value={card.count} icon={Activity} /></Link>)}</div>
    <section className="mt-10"><h2 className="mb-5 text-xl font-semibold text-navy">Your workspace</h2><div className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">{navForRoles(access.roles).filter(n => n.to !== "/staff").map(n => <Link key={n.to} to={n.to} className="flex items-center gap-3 border-b py-5"><n.icon className="size-5 text-primary"/><span className="font-medium">{n.label}</span><ArrowUpRight className="ml-auto size-4 text-muted-foreground"/></Link>)}</div></section></div>;
}
