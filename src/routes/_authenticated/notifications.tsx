import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BellRing, Inbox } from "lucide-react";
import { markRead } from "@/services/manage.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { notificationsOptions } from "@/services/workspace-query";
import { notificationSearchSchema } from "@/services/workspace.functions";
import { pageMeta } from "@/lib/customer-schemas";
import { formatDateTime } from "@/lib/format";
import { DataTable } from "@/components/common/DataTable";
import { FilterSelect, CustomerPageError } from "@/components/common/CatalogPages";
import { Input } from "@/components/ui/input";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
import { zodValidator } from "@/lib/zod-validator";
import { accessQueryOptions } from "@/services/access-query";

export const Route = createFileRoute("/_authenticated/notifications")({
  validateSearch: zodValidator(notificationSearchSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(notificationsOptions(deps)),
  head: () => pageMeta("Notifications", "Your private FleetRent account notifications."),
  pendingComponent: LoadingSkeleton,
  errorComponent: CustomerPageError,
  notFoundComponent: NotFoundContent,
  component: Page,
});

function Page() {
  const mark = useServerFn(markRead);
  const client = useQueryClient();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(notificationsOptions(search));
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const backTo = access.roles.includes("customer") ? "/portal" : "/staff";

  return (
    <main className="fr-notifications-page mx-auto max-w-6xl">
      <Button asChild variant="outline" className="fr-page-back fr-page-back-spaced mb-5">
        <Link to={backTo}><ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard</Link>
      </Button>
      <section className="fr-notifications-hero">
        <div className="fr-notifications-icon"><BellRing className="h-7 w-7" /></div>
        <div><p className="fr-settings-eyebrow">YOUR ACTIVITY</p><h1>Notifications</h1><p>Stay up to date with reservation and account activity.</p></div>
        <div className="fr-notifications-count"><span>{data.total}</span><small>Total alerts</small></div>
      </section>
      <section className="fr-notifications-content fr-notifications-inbox">
        <div className="fr-notifications-toolbar">
          <div className="fr-notifications-toolbar-title"><Inbox className="h-5 w-5" /><div><h2>Notification inbox</h2><p>Updates connected to your FleetRent account.</p></div></div>
        </div>
        <div className="fr-notifications-table">
          <DataTable
            rows={data.rows}
            rowKey={r => r.id}
            total={data.total}
            page={search.page}
            pageSize={20}
            onPageChange={page => void navigate({ search: prev => ({ ...prev, page }) })}
            columns={[
              { key: "title", header: "Notification", cell: r => <div><p className="font-medium">{r.title}</p><p className="mt-1 max-w-lg whitespace-pre-wrap text-sm text-muted-foreground">{r.body}</p></div> },
              { key: "status", header: "Status", cell: r => <span className={r.is_read ? "fr-notification-read" : "fr-notification-unread"}>{r.is_read ? "Read" : "Unread"}</span> },
              { key: "date", header: "Date", cell: r => formatDateTime(r.created_at) },
              { key: "read", header: "", cell: r => !r.is_read ? <Button variant="outline" size="sm" className="fr-notification-mark-read" onClick={async () => {
                try { await mark({ data: { id: r.id } }); await client.invalidateQueries({ queryKey: ["notifications"] }); }
                catch (cause) { toast.error(cause instanceof Error ? cause.message : "Not updated."); }
              }}>Mark read</Button> : null },
            ]}
            emptyTitle="No notifications"
            toolbar={<div className="fr-notifications-filters"><Input aria-label="Search notifications" placeholder="Search notifications" value={search.search} onChange={e => void navigate({ search: prev => ({ ...prev, search: e.target.value, page: 1 }) })} /><FilterSelect label="Status" value={search.status === "all" ? "" : search.status} options={[{ value: "read", label: "Read" }, { value: "unread", label: "Unread" }]} onChange={status => void navigate({ search: prev => ({ ...prev, status: status === "read" || status === "unread" ? status : "all", page: 1 }) })} /></div>}
          />
        </div>
      </section>
    </main>
  );
}
