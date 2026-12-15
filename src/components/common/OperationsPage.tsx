import { ManagedFormDialog } from "./ManagedFormDialog";
import { VehiclePhotosDialog } from "./VehiclePhotosDialog";
import { AgreementDialog } from "./AgreementDialog";
import { ScheduleDialog } from "./ScheduleDialog";
import type { ManagedAction } from "@/lib/managed-forms";
import { Suspense, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { operationSearchSchema } from "@/lib/schemas";
import { HandoverDialog } from "./HandoverDialog";
import { InvoiceDialog } from "./InvoiceDialog";
import { Button } from "@/components/ui/button";
import { accessQueryOptions } from "@/services/access-query";
import { operationsQueryOptions } from "@/services/operations-query";
import {
  OPERATION_CONFIG,
  OPERATION_PAGE_SIZE,
  type OperationKind,
  type OperationRow,
} from "@/lib/operations";
import { formatDateTime, formatPHP } from "@/lib/format";
import { DataTable, type Column, type SortState } from "./DataTable";
import { FilterBar } from "./FilterBar";
import { SearchInput } from "./SearchInput";
import { PageHeader } from "./PageHeader";
import { MaintenanceDialog } from "./MaintenanceDialog";
import { OperationActionDialog, type OperationAction } from "./OperationActionDialog";
import { PublicationDialog } from "./PublicationDialog";
import { LoadingSkeleton } from "./LoadingSkeleton";

export function OperationsPage({
  kind,
  description, search, onChange,
}: {
  kind: OperationKind;
  description: string;
  search: z.infer<typeof operationSearchSchema>;
  onChange: (patch: Partial<z.infer<typeof operationSearchSchema>>) => void;
}) {
  const config = OPERATION_CONFIG[kind];
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const status = search.status;
  const page = search.page;
  const sort: SortState = { key: search.sort, dir: search.direction };
  const setPage = (page: number) => onChange({ page });
  const [managed, setManaged] = useState<{action:ManagedAction;id:string|null}|null>(null);
  const [photos, setPhotos] = useState<string|null>(null);
  const [agreement, setAgreement] = useState<string|null>(null);
  const [schedules, setSchedules] = useState(false);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [handover, setHandover] = useState<{ row: OperationRow; mode: "pickup" | "return" } | null>(null);
  const [publicationId, setPublicationId] = useState<string | null>(null);
  const [maintenanceId, setMaintenanceId] = useState<string | null>(null);
  const [action, setAction] = useState<{ row: OperationRow; action: OperationAction } | null>(null);
  const query = useSuspenseQuery(operationsQueryOptions(kind, search));
  const has = (role: Parameters<typeof access.roles.includes>[0]) => access.roles.includes(role);

  function actions(row: OperationRow) {
    const buttons: { label: string; onClick: () => void }[] = [];
    if (kind === "fleet" && has("fleet_manager") && row.status !== "retired") buttons.push({label:"Edit",onClick:()=>setManaged({action:"vehicle",id:row.id})},{label:"Photos",onClick:()=>setPhotos(row.id)});
    if (kind === "reservations" && has("rental_officer") && row.status === "approved") buttons.push({label:"Agreement",onClick:()=>setAgreement(row.id)});
    if (kind === "rentals" && has("rental_officer") && row.status === "returned") buttons.push({label:"Complete",onClick:()=>setManaged({action:"complete",id:row.id})});
    if (kind === "maintenance" && (has("fleet_manager") || has("mechanic")) && !["completed","cancelled"].includes(row.status)) buttons.push({label:"Update",onClick:()=>setManaged({action:"maintenance",id:row.id})});
    if (kind === "invoices") buttons.push({ label: "Open", onClick: () => setInvoiceId(row.id) });
    if (kind === "reservations" && has("rental_officer") && row.status === "approved") buttons.push({ label: "Pickup", onClick: () => setHandover({ row, mode: "pickup" }) });
    if (kind === "rentals" && has("rental_officer") && ["active", "overdue"].includes(row.status)) buttons.push({ label: "Return", onClick: () => setHandover({ row, mode: "return" }) });
    if (kind === "maintenance")
      buttons.push({ label: "Open", onClick: () => setMaintenanceId(row.id) });
    if (kind === "reservations" && has("rental_officer") && row.status === "pending")
      buttons.push(
        { label: "Approve", onClick: () => setAction({ row, action: "approve" }) },
        { label: "Reject", onClick: () => setAction({ row, action: "reject" }) },
      );
    if (
      kind === "reservations" &&
      has("rental_officer") &&
      (row.status === "pending" || row.status === "approved")
    )
      buttons.push({ label: "Cancel", onClick: () => setAction({ row, action: "cancel" }) });
    if (
      kind === "fleet" &&
      has("fleet_manager") &&
      ["available", "unavailable"].includes(row.status)
    )
      buttons.push({
        label: "Availability",
        onClick: () => setAction({ row, action: "availability" }),
      });
    if (kind === "fleet" && has("fleet_manager"))
      buttons.push({ label: "Publication", onClick: () => setPublicationId(row.id) });
    if (kind === "payments" && has("finance_officer") && row.status === "recorded")
      buttons.push({ label: "Void", onClick: () => setAction({ row, action: "void" }) });
    if (kind === "penalties" && has("finance_officer") && row.status !== "waived")
      buttons.push({ label: "Waive", onClick: () => setAction({ row, action: "waive" }) });
    return buttons.length ? (
      <div className={kind === "fleet" ? "fr-fleet-row-actions flex flex-wrap gap-2" : "flex flex-wrap gap-1"}>
        {buttons.map((b) => (
          <Button key={b.label} size="sm" variant="outline" className={kind === "fleet" ? `fr-fleet-action fr-fleet-action-${b.label.toLowerCase()}` : undefined} onClick={b.onClick}>
            {b.label}
          </Button>
        ))}
      </div>
    ) : null;
  }
  const columns: Column<OperationRow>[] = [
    {
      key: "reference",
      header: kind === "audit" ? "Table" : "Reference",
      sortable: true,
      cell: (r) => <span className="font-medium">{r.reference}</span>,
    },
    {
      key: "title",
      header: "Details",
      cell: (r) => <span className="line-clamp-2 break-all">{r.title}</span>,
    },
    {
      key: "date",
      header: "Date",
      sortable: true,
      cell: (r) => (r.date ? formatDateTime(r.date) : "—"),
    },
    {
      key: "status",
      header: kind === "audit" ? "Action" : "Status",
      sortable: true,
      cell: (r) => <span className="capitalize">{r.status.replaceAll("_", " ")}</span>,
    },
    ...(kind === "rentals" || kind === "audit"
      ? []
      : [
          {
            key: "amount",
            header: config.amount,
            sortable: true,
            className: "text-right",
            cell: (r: OperationRow) => (r.amount === null ? "—" : formatPHP(r.amount)),
          },
        ]),
    ...(kind === "audit"
      ? [
          {
            key: "changes",
            header: "Before / after",
            cell: (r: OperationRow) => (
              <details>
                <summary className="cursor-pointer text-primary">View</summary>
                <pre className="max-w-md overflow-auto text-xs">
                  {JSON.stringify({ before: r.before, after: r.after }, null, 2)}
                </pre>
              </details>
            ),
          },
        ]
      : []),
    { key: "actions", header: "", cell: actions },
  ];
  return (
    <>
      <PageHeader title={config.title} description={description} actions={<>
        {kind === "fleet" && has("fleet_manager") && <Button onClick={()=>setManaged({action:"vehicle",id:null})}>Add vehicle</Button>}
        {kind === "maintenance" && (has("fleet_manager")||has("mechanic")) && <Button onClick={()=>setManaged({action:"maintenance",id:null})}>Request maintenance</Button>}
        {kind === "maintenance" && has("fleet_manager") && <Button variant="outline" onClick={()=>setSchedules(true)}>Schedules</Button>}
      </>} />
      <DataTable
        columns={columns}
        rows={query.data?.rows ?? []}
        rowKey={(r) => r.id}
        total={query.data?.total ?? 0}
        page={page}
        pageSize={OPERATION_PAGE_SIZE}
        onPageChange={setPage}
        sort={sort}
        onSortChange={(s) => {
          onChange({ sort: z.enum(["reference", "date", "status", "amount"]).parse(s.key), direction: s.dir, page: 1 });
        }}
        isLoading={query.isPending}
        error={query.error ?? undefined}
        onRetry={() => void query.refetch()}
        emptyTitle={`No ${config.title.toLowerCase()} yet`}
        toolbar={
          <FilterBar
            search={
              <SearchInput
                value={search.search}
                onChange={(v) => {
                  onChange({ search: v, page: 1 });
                }}
                placeholder={kind === "audit" ? "Search table" : "Search reference"}
              />
            }
            filters={[
              {
                key: "status",
                label: kind === "audit" ? "Actions" : "Statuses",
                options: config.statuses.map((s) => ({ value: s, label: s.replaceAll("_", " ") })),
              },
            ]}
            values={{ status }}
            onChange={(_, v) => {
              onChange({ status: v ?? "", page: 1 });
            }}
            onReset={() => {
              onChange({ search: "", status: "", page: 1 });
            }}
          />
        }
      />
      {managed && <ManagedFormDialog action={managed.action} id={managed.id} onClose={()=>setManaged(null)}/> }
      {photos && <VehiclePhotosDialog id={photos} onClose={()=>setPhotos(null)}/> }
      {agreement && <AgreementDialog id={agreement} onClose={()=>setAgreement(null)}/> }
      {schedules && <ScheduleDialog onClose={()=>setSchedules(false)}/> }
      {invoiceId && <InvoiceDialog id={invoiceId} onClose={() => setInvoiceId(null)} />}
      {handover && <HandoverDialog id={handover.row.id} reference={handover.row.reference} mode={handover.mode} onClose={() => setHandover(null)} />}
      {publicationId && (
        <PublicationDialog id={publicationId} onClose={() => setPublicationId(null)} />
      )}
      {maintenanceId && (
        <MaintenanceDialog id={maintenanceId} onClose={() => setMaintenanceId(null)} />
      )}
      {action && (
        <OperationActionDialog
          row={action.row}
          action={action.action}
          onClose={() => setAction(null)}
        />
      )}
    </>
  );
}
export function OperationsRoute(props: { kind: OperationKind; description: string; search: z.infer<typeof operationSearchSchema>; onChange: (patch: Partial<z.infer<typeof operationSearchSchema>>) => void }) {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <OperationsPage {...props} />
    </Suspense>
  );
}
