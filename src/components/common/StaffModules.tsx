import { ManagedFormDialog } from "./ManagedFormDialog";
import { useState, type ReactNode } from "react";
import { getRouteApi, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Download, Eye, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  customersQueryOptions,
  customerLicensePreviewOptions,
  inspectionsQueryOptions,
  inspectionItemsQueryOptions,
  reportsQueryOptions,
  usersQueryOptions,
  settingsQueryOptions,
} from "@/services/staff-query";
import type { CustomerRow, InspectionRow, UserRow } from "@/services/staff.functions";
import {
  customerInput,
  inspectionInput,
  userInput,
  STAFF_PAGE_SIZE,
  type StaffSearch,
} from "@/lib/staff-modules";
import { ROLE_LABELS, ROLES } from "@/lib/permissions";
import { CUSTOMER_VERIFICATION, INSPECTION_TYPES, PROFILE_STATUSES } from "@/lib/schemas";
import { formatDateTime, formatPHP } from "@/lib/format";
import { DataTable, type Column } from "./DataTable";
import { FilterBar } from "./FilterBar";
import { SearchInput } from "./SearchInput";
import { PageHeader } from "./PageHeader";
import { KpiCard } from "./KpiCard";
import { ErrorState } from "./ErrorState";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { EmptyState } from "./EmptyState";

const words = (s: string) => s.replaceAll("_", " ");
export function StaffModuleError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  const boundary = useQueryErrorResetBoundary();
  return (
    <ErrorState
      message="These records could not be loaded. Your account may not have access."
      onRetry={() => {
        boundary.reset();
        void router.invalidate().then(reset);
      }}
    />
  );
}
function AccessNote({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-2 border-l-2 border-primary bg-muted p-3 text-sm text-muted-foreground">
      <ShieldCheck className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
function Controls({
  search,
  change,
  statuses,
  placeholder,
}: {
  search: StaffSearch;
  change: (patch: StaffSearch) => void;
  statuses: readonly string[];
  placeholder: string;
}) {
  return (
    <FilterBar
      search={
        <SearchInput
          value={search.search ?? ""}
          onChange={(v) => change({ search: v, page: 1 })}
          placeholder={placeholder}
        />
      }
      filters={
        statuses.length
          ? [
              {
                key: "status",
                label: "Statuses",
                options: statuses.map((s) => ({ value: s, label: words(s) })),
              },
            ]
          : []
      }
      values={{ status: search.status || undefined }}
      onChange={(_, v) => change({ status: v ?? "", page: 1 })}
      onReset={() => change({ status: "", page: 1 })}
    />
  );
}

export function CustomersPage() {
  const route = getRouteApi("/_authenticated/staff/customers");
  const s = route.useSearch();
  const navigate = route.useNavigate();
  const change = (patch: StaffSearch) => {
    void navigate({ search: (prev) => ({ ...prev, ...patch }) });
  };
  const { data, isFetching } = useSuspenseQuery(customersQueryOptions(customerInput(s)));
  const [selected, select] = useState<CustomerRow | null>(null);
  const cols: Column<CustomerRow>[] = [
    {
      key: "code",
      header: "Customer",
      sortable: !data.limited,
      cell: (c) => <span className="font-medium">{c.code}</span>,
    },
    { key: "name", header: "Name", sortable: !data.limited, cell: (c) => c.name },
    {
      key: "verification",
      header: "Verification",
      cell: (c) => <span className="capitalize">{c.verification}</span>,
    },
    { key: "license", header: "License", cell: (c) => c.licenseLast4 },
    {
      key: "open",
      header: "",
      cell: (c) => (
        <Button variant="outline" size="sm" onClick={() => select(c)}>
          <Eye />
          View
        </Button>
      ),
    },
  ];
  return (
    <>
      <PageHeader title="Customers" />
      <AccessNote>
        {data.limited
          ? "Masked customer access. Verification and account changes are restricted to Rental Officers."
          : "Review customer verification and account status using your Rental Officer authority."}
      </AccessNote>
      <DataTable
        columns={cols}
        rows={data.rows}
        rowKey={(r) => r.id}
        total={data.total}
        page={s.page ?? 1}
        pageSize={STAFF_PAGE_SIZE}
        onPageChange={(page) => change({ page })}
        sort={{ key: customerInput(s).sort, dir: s.direction ?? "desc" }}
        onSortChange={(sort) => change({ sort: sort.key, direction: sort.dir, page: 1 })}
        isLoading={isFetching}
        emptyTitle="No customers found"
        toolbar={
          <Controls
            search={s}
            change={change}
            statuses={data.limited ? [] : CUSTOMER_VERIFICATION}
            placeholder={data.limited ? "Search customer name" : "Search name or customer code"}
          />
        }
      />
      {selected && (
        <Dialog
          open
          onOpenChange={(o) => {
            if (!o) select(null);
          }}
        >
          <DialogContent className="fr-staff-dialog">
            <DialogHeader>
              <DialogTitle>{selected.name}</DialogTitle>
              <DialogDescription>{selected.code}</DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <dt>Verification</dt>
              <dd>{selected.verification}</dd>
              <dt>Identification</dt>
              <dd>{selected.idLast4}</dd>
              <dt>License</dt>
              <dd>{selected.licenseLast4}</dd>
              {selected.licenseExpiry && (
                <>
                  <dt>License expiry</dt>
                  <dd>{selected.licenseExpiry}</dd>
                </>
              )}
              {selected.account && (
                <>
                  <dt>Account</dt>
                  <dd>{selected.account}</dd>
                </>
              )}
            </dl>
            {data.canManage && (
              <>
                <CustomerLicensePreview customerId={selected.id} />
                <ManagedCustomerReview row={selected} />
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
function CustomerLicensePreview({ customerId }: { customerId: string }) {
  const q = useQuery(customerLicensePreviewOptions(customerId));

  return (
    <section className="space-y-2 border-t pt-4">
      <h3 className="text-sm font-semibold">Uploaded driver's license</h3>
      {q.isPending ? (
        <LoadingSkeleton rows={3} />
      ) : q.isError ? (
        <ErrorState message="License image could not be loaded." onRetry={() => void q.refetch()} />
      ) : !q.data?.url ? (
        <EmptyState title="No license image uploaded" />
      ) : (
        <img
          src={q.data.url}
          alt="Customer driver's license"
          className="max-h-80 w-full rounded-lg border bg-muted object-contain"
          referrerPolicy="no-referrer"
        />
      )}
    </section>
  );
}
function InspectionDetails({ row, close }: { row: InspectionRow; close: () => void }) {
  const q = useQuery(inspectionItemsQueryOptions(row.id));
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <DialogContent className="fr-inspection-dialog max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {row.plate} · {words(row.type)}
          </DialogTitle>
          <DialogDescription>
            {row.rental} · {formatDateTime(row.date)}
          </DialogDescription>
        </DialogHeader>
        <dl className="fr-inspection-details grid grid-cols-2 gap-2 text-sm">
          <dt>Odometer</dt>
          <dd>{row.odometer.toLocaleString()} km</dd>
          <dt>Fuel</dt>
          <dd>{words(row.fuel)}</dd>
          <dt>Overall condition</dt>
          <dd>{row.condition ?? "Not recorded"}</dd>
        </dl>
        {row.remarks && <p className="break-words text-sm">{row.remarks}</p>}
        {q.isPending ? (
          <LoadingSkeleton rows={4} />
        ) : q.isError ? (
          <ErrorState onRetry={() => void q.refetch()} />
        ) : !q.data?.length ? (
          <EmptyState title="No checklist items" />
        ) : (
          <ul className="fr-inspection-checklist divide-y">
            {q.data.map((i) => (
              <li key={i.id} className="py-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="capitalize">{i.item}</span>
                  <span className="capitalize">{words(i.condition)}</span>
                </div>
                {i.remarks && (
                  <p className="mt-1 break-words text-xs text-muted-foreground">{i.remarks}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function InspectionsPage() {
  const route = getRouteApi("/_authenticated/staff/inspections");
  const s = route.useSearch();
  const navigate = route.useNavigate();
  const change = (patch: StaffSearch) => {
    void navigate({ search: (prev) => ({ ...prev, ...patch }) });
  };
  const { data, isFetching } = useSuspenseQuery(inspectionsQueryOptions(inspectionInput(s)));
  const [row, select] = useState<InspectionRow | null>(null);
  const cols: Column<InspectionRow>[] = [
    {
      key: "plate",
      header: "Vehicle",
      cell: (i) => <span className="font-medium">{i.plate}</span>,
    },
    { key: "type", header: "Inspection", cell: (i) => words(i.type) },
    { key: "date", header: "Date", sortable: true, cell: (i) => formatDateTime(i.date) },
    {
      key: "odometer",
      header: "Odometer",
      sortable: true,
      cell: (i) => `${i.odometer.toLocaleString()} km`,
    },
    {
      key: "view",
      header: "",
      cell: (i) => (
        <Button variant="outline" size="sm" onClick={() => select(i)}>
          <Eye />
          Checklist
        </Button>
      ),
    },
  ];
  return (
    <>
      <PageHeader title="Inspections" />
      <AccessNote>
        Read-only inspection history. Mechanics see inspections allowed by their assigned work.
        Inspection creation is part of vehicle pickup and return.
      </AccessNote>
      <DataTable
        columns={cols}
        rows={data.rows}
        rowKey={(i) => i.id}
        total={data.total}
        page={s.page ?? 1}
        pageSize={STAFF_PAGE_SIZE}
        onPageChange={(page) => change({ page })}
        sort={{ key: inspectionInput(s).sort, dir: s.direction ?? "desc" }}
        onSortChange={(sort) => change({ sort: sort.key, direction: sort.dir, page: 1 })}
        isLoading={isFetching}
        emptyTitle="No inspections found"
        toolbar={
          <Controls
            search={s}
            change={change}
            statuses={INSPECTION_TYPES}
            placeholder="Search vehicle plate"
          />
        }
      />
      {row && <InspectionDetails row={row} close={() => select(null)} />}
    </>
  );
}
export function UsersPage() {
  const route = getRouteApi("/_authenticated/staff/users");
  const s = route.useSearch();
  const navigate = route.useNavigate();
  const change = (patch: StaffSearch) => {
    void navigate({ search: (prev) => ({ ...prev, ...patch }) });
  };
  const { data, isFetching } = useSuspenseQuery(usersQueryOptions(userInput(s)));
  const [edit, setEdit] = useState<UserRow | null>(null);
  const cols: Column<UserRow>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      cell: (u) => <span className="font-medium">{u.name}</span>,
    },
    {
      key: "email",
      header: "Email",
      sortable: true,
      cell: (u) => <span className="break-all">{u.email}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (u) => <span className="capitalize">{u.status}</span>,
    },
    {
      key: "roles",
      header: "Assigned roles",
      cell: (u) =>
        u.roles
          .map((r) => {
            const role = ROLES.find((v) => v === r);
            return role ? ROLE_LABELS[role] : r;
          })
          .join(", ") || "No roles assigned",
    },
    { key: "created", header: "Joined", sortable: true, cell: (u) => formatDateTime(u.created) },
    {
      key: "manage",
      header: "",
      cell: (u) =>
        u.id !== data.me ? (
          <Button variant="outline" size="sm" onClick={() => setEdit(u)}>
            Manage
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Your account</span>
        ),
    },
    {
      key: "login",
      header: "Last sign-in",
      cell: (u) => (u.lastLogin ? formatDateTime(u.lastLogin) : "Never"),
    },
  ];
  return (
    <>
      <PageHeader title="Users & Roles" />
      <AccessNote>
        Administrator-only account review. Manage other accounts with a mandatory reason; your own
        account and the last active administrator are protected.
      </AccessNote>
      <DataTable
        columns={cols}
        rows={data.rows}
        rowKey={(u) => u.id}
        total={data.total}
        page={s.page ?? 1}
        pageSize={STAFF_PAGE_SIZE}
        onPageChange={(page) => change({ page })}
        sort={{ key: userInput(s).sort, dir: s.direction ?? "desc" }}
        onSortChange={(sort) => change({ sort: sort.key, direction: sort.dir, page: 1 })}
        isLoading={isFetching}
        emptyTitle="No users found"
        toolbar={
          <Controls
            search={s}
            change={change}
            statuses={PROFILE_STATUSES}
            placeholder="Search name or email"
          />
        }
      />
      {edit && (
        <ManagedFormDialog
          action="account"
          id={edit.id}
          initial={{ status: edit.status, roles: edit.roles, reason: "" }}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
export function SettingsPage() {
  const route = getRouteApi("/_authenticated/staff/settings");
  const s = route.useSearch();
  const navigate = route.useNavigate();
  const { data } = useSuspenseQuery(settingsQueryOptions);
  const [editTerms, setEditTerms] = useState(false);
  const filtered = data.rows
    .filter((r) =>
      `${r.key} ${r.description ?? ""}`.toLowerCase().includes((s.search ?? "").toLowerCase()),
    )
    .sort((a, b) => (s.direction === "desc" ? -1 : 1) * a.key.localeCompare(b.key));
  const page = Math.min(s.page ?? 1, Math.max(1, Math.ceil(filtered.length / STAFF_PAGE_SIZE)));
  type Row = (typeof data.rows)[number];
  const cols: Column<Row>[] = [
    {
      key: "key",
      header: "Setting",
      sortable: true,
      cell: (r) => <span className="font-medium capitalize">{words(r.key)}</span>,
    },
    {
      key: "value",
      header: "Current value",
      cell: (r) => (
        <span className="block max-w-md whitespace-pre-wrap break-words text-sm">
          {String(r.value)}
        </span>
      ),
    },
    { key: "description", header: "Description", cell: (r) => r.description ?? "—" },
    { key: "updated", header: "Updated", cell: (r) => formatDateTime(r.updatedAt) },
  ];
  return (
    <>
      <PageHeader
        title="Settings"
        actions={
          data.canEdit ? (
            <Button onClick={() => setEditTerms(true)}>Edit rental terms</Button>
          ) : undefined
        }
      />
      <AccessNote>
        Approved numerical business rules are locked. Administrators can update rental terms with a
        reason.
      </AccessNote>
      <DataTable
        columns={cols}
        rows={filtered.slice((page - 1) * STAFF_PAGE_SIZE, page * STAFF_PAGE_SIZE)}
        rowKey={(r) => r.key}
        total={filtered.length}
        page={page}
        pageSize={STAFF_PAGE_SIZE}
        onPageChange={(page) => {
          void navigate({ search: (prev) => ({ ...prev, page }) });
        }}
        sort={{ key: "key", dir: s.direction ?? "asc" }}
        onSortChange={(sort) => {
          void navigate({ search: (prev) => ({ ...prev, direction: sort.dir }) });
        }}
        emptyTitle="No settings found"
        toolbar={
          <SearchInput
            value={s.search ?? ""}
            onChange={(search) => {
              void navigate({ search: (prev) => ({ ...prev, search, page: 1 }) });
            }}
            placeholder="Search settings"
          />
        }
      />
      {editTerms && (
        <ManagedFormDialog
          action="terms"
          initial={{
            terms: String(data.rows.find((r) => r.key === "rental_terms_text")?.value ?? ""),
            reason: "",
          }}
          onClose={() => setEditTerms(false)}
        />
      )}
    </>
  );
}

export function ReportsPage() {
  const { data } = useSuspenseQuery(reportsQueryOptions);
  const route = getRouteApi("/_authenticated/staff/reports");
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const page = Math.min(search.page ?? 1, 2);
  const setPage = (page: number) => {
    void navigate({ search: (prev) => ({ ...prev, page }) });
  };
  function download() {
    const lines = [
      "Category,Period or status,Value",
      ...data.fleet.map((f) => `Fleet,${f.status},${f.count}`),
      ...(data.finance && !data.finance.truncated
        ? data.finance.months.map((m) => `Collections,${m.month},${m.collected.toFixed(2)}`)
        : []),
    ];
    const url = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "fleetrent-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <Button variant="outline" className="fr-export-figures" onClick={download}>
            <Download />
            Export figures
          </Button>
        }
      />
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">Fleet status</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.fleet.map((f) => (
            <KpiCard key={f.status} label={words(f.status)} value={f.count} />
          ))}
        </div>
      </section>
      {data.finance && (
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold">Finance</h2>
          {data.finance.truncated && (
            <AccessNote>
              More than 1,000 finance records match. Monetary totals are withheld to avoid
              presenting incomplete figures.
            </AccessNote>
          )}
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <KpiCard label="Outstanding invoices" value={data.finance.outstandingCount} />
            <KpiCard
              label="Outstanding balance"
              value={
                data.finance.truncated ? "Unavailable" : formatPHP(data.finance.outstandingTotal)
              }
            />
          </div>
          {!data.finance.truncated && (
            <DataTable
              columns={[
                { key: "month", header: "Month", cell: (r) => r.month },
                { key: "payments", header: "Recorded payments", cell: (r) => r.payments },
                { key: "collected", header: "Collected", cell: (r) => formatPHP(r.collected) },
              ]}
              rows={data.finance.months}
              rowKey={(r) => r.month}
              total={data.finance.months.length}
              page={1}
              pageSize={STAFF_PAGE_SIZE}
              onPageChange={() => {}}
              emptyTitle="No recorded collections in the last six months"
            />
          )}
        </section>
      )}
      {data.maintenance && (
        <section>
          <h2 className="mb-4 text-lg font-semibold">Maintenance due within 14 days</h2>
          <DataTable
            columns={[
              { key: "plate", header: "Vehicle", cell: (r) => r.plate },
              { key: "task", header: "Task", cell: (r) => r.task },
              { key: "due", header: "Due", cell: (r) => r.due ?? "—" },
            ]}
            rows={data.maintenance.slice((page - 1) * 10, page * 10)}
            rowKey={(r) => `${r.plate}-${r.task}-${r.due}`}
            total={data.maintenance.length}
            page={page}
            pageSize={10}
            onPageChange={setPage}
            emptyTitle="No upcoming maintenance"
          />
          <p className="mt-2 text-xs text-muted-foreground">Up to 20 earliest due tasks.</p>
        </section>
      )}
    </>
  );
}

function ManagedCustomerReview({ row }: { row: CustomerRow }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Review verification and account</Button>
      {open && (
        <ManagedFormDialog
          action="review"
          id={row.id}
          initial={{ verification: row.verification, account: row.account ?? "active", reason: "" }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
