import { Suspense, useState } from "react";
import { useQuery, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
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

type SortKey = "reference" | "date" | "status" | "amount";
export function OperationsPage({
  kind,
  description,
}: {
  kind: OperationKind;
  description: string;
}) {
  const config = OPERATION_CONFIG[kind];
  const { data: access } = useSuspenseQuery(accessQueryOptions);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState>({ key: "date", dir: "desc" });
  const [publicationId, setPublicationId] = useState<string | null>(null);
  const [maintenanceId, setMaintenanceId] = useState<string | null>(null);
  const [action, setAction] = useState<{ row: OperationRow; action: OperationAction } | null>(null);
  const query = useQuery({
    ...operationsQueryOptions(kind, {
      search,
      status: status ?? "",
      page,
      sort: sort.key as SortKey,
      direction: sort.dir,
    }),
    placeholderData: keepPreviousData,
  });
  const has = (role: Parameters<typeof access.roles.includes>[0]) => access.roles.includes(role);

  function actions(row: OperationRow) {
    const buttons: { label: string; onClick: () => void }[] = [];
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
      <div className="flex flex-wrap gap-1">
        {buttons.map((b) => (
          <Button key={b.label} size="sm" variant="outline" onClick={b.onClick}>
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
      <PageHeader title={config.title} description={description} />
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
          setSort(s);
          setPage(1);
        }}
        isLoading={query.isPending}
        error={query.error ?? undefined}
        onRetry={() => void query.refetch()}
        emptyTitle={`No ${config.title.toLowerCase()} yet`}
        toolbar={
          <FilterBar
            search={
              <SearchInput
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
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
              setStatus(v);
              setPage(1);
            }}
            onReset={() => {
              setStatus(undefined);
              setPage(1);
            }}
          />
        }
      />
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
export function OperationsRoute(props: { kind: OperationKind; description: string }) {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <OperationsPage {...props} />
    </Suspense>
  );
}
