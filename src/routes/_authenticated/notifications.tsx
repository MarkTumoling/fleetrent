import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { useSuspenseQuery } from "@tanstack/react-query";
import { notificationsOptions } from "@/services/workspace-query";
import { notificationSearchSchema } from "@/services/workspace.functions";
import { pageMeta } from "@/lib/customer-schemas";
import { formatDateTime } from "@/lib/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/PageHeader";
import { FilterSelect, CustomerPageError } from "@/components/common/CatalogPages";
import { Input } from "@/components/ui/input";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { NotFoundContent } from "@/components/common/NotFound";
export const Route = createFileRoute("/_authenticated/notifications")({
  validateSearch: zodValidator(notificationSearchSchema), loaderDeps: ({ search })=>search,
  loader: ({ context, deps })=>context.queryClient.ensureQueryData(notificationsOptions(deps)),
  head: ()=>pageMeta("Notifications", "Your private FleetRent account notifications."),
  pendingComponent: LoadingSkeleton, errorComponent: CustomerPageError, notFoundComponent: NotFoundContent, component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();const {data}=useSuspenseQuery(notificationsOptions(search));return <main className="mx-auto max-w-5xl px-4 py-8"><PageHeader title="Notifications"/><DataTable rows={data.rows} rowKey={r=>r.id} total={data.total} page={search.page} pageSize={20} onPageChange={page=>void navigate({search:prev=>({...prev,page})})} columns={[{key:"title",header:"Notification",cell:r=><div><p className="font-medium">{r.title}</p><p className="mt-1 max-w-lg whitespace-pre-wrap text-sm text-muted-foreground">{r.body}</p></div>},{key:"status",header:"Status",cell:r=>r.is_read?"Read":"Unread"},{key:"date",header:"Date",cell:r=>formatDateTime(r.created_at)}]} emptyTitle="No notifications" toolbar={<div className="grid gap-4 border-b p-4 sm:grid-cols-2"><Input aria-label="Search notifications" placeholder="Search notifications" value={search.search} onChange={e=>void navigate({search:prev=>({...prev,search:e.target.value,page:1})})}/><FilterSelect label="Status" value={search.status==="all"?"":search.status} options={[{value:"read",label:"Read"},{value:"unread",label:"Unread"}]} onChange={status=>void navigate({search:prev=>({...prev,status:status==="read"||status==="unread"?status:"all",page:1})})}/></div>}/></main>;}
