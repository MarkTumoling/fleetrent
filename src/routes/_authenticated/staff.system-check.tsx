import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { RefreshCw, Database, ShieldCheck } from "lucide-react";
import { systemQueryOptions } from "@/services/system-query";
import { PageHeader } from "@/components/common/PageHeader";
import { KpiCard } from "@/components/common/KpiCard";
import { Button } from "@/components/ui/button";
import { CustomerPageError } from "@/components/common/CatalogPages";
import { NotFoundContent } from "@/components/common/NotFound";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { formatDateTime } from "@/lib/format";
export const Route = createFileRoute("/_authenticated/staff/system-check")({
  loader: ({ context }) => context.queryClient.ensureQueryData(systemQueryOptions),
  head: () => ({ meta: [{ title: "System Check · FleetRent" }, { name: "description", content: "Administrator-only FleetRent connection and database checks." }, { property: "og:title", content: "System Check · FleetRent" }, { property: "og:description", content: "Administrator-only FleetRent connection and database checks." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  pendingComponent: () => <LoadingSkeleton variant="cards" rows={4} />,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: SystemCheck,
});
function SystemCheck() {
  const { data, isFetching } = useSuspenseQuery(systemQueryOptions);
  const queryClient = useQueryClient();
  return <>
    <PageHeader title="System Check" actions={<Button variant="outline" disabled={isFetching} onClick={() => void queryClient.invalidateQueries({ queryKey: systemQueryOptions.queryKey })}><RefreshCw className={isFetching ? "animate-spin" : ""} />Check again</Button>} />
    <div className="mb-6 flex flex-wrap items-center gap-4 text-sm"><span className="inline-flex items-center gap-2 text-success"><Database className="h-4 w-4" />Backend reachable</span><span className="inline-flex items-center gap-2 text-success"><ShieldCheck className="h-4 w-4" />Administrator verified</span></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><KpiCard label="Application tables" value={data.tables} /><KpiCard label="Tables without row protection" value={data.withoutRls} /><KpiCard label="Roles" value={data.roles} /><KpiCard label="System settings" value={data.settings} /></div>
    <p className="mt-6 text-sm text-muted-foreground">Checked {formatDateTime(data.checkedAt)}</p>
  </>;
}