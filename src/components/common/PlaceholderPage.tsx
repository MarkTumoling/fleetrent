import { useState } from "react";
import { Activity } from "lucide-react";
import { PageHeader } from "./PageHeader";
import { DataTable, type Column, type SortState } from "./DataTable";
import { SearchInput } from "./SearchInput";
import { FilterBar } from "./FilterBar";
import { KpiCard } from "./KpiCard";
import { EmptyState } from "./EmptyState";
import { ExportButton } from "./ExportButton";
import type { Status } from "./StatusBadge";

type Row = { id: string };
export function PlaceholderPage({ title, description, kind = "simple", columns = [], statuses = [], kpis = [] }: {
  title: string; description?: string | undefined; kind?: "list" | "dashboard" | "simple" | undefined;
  columns?: string[] | undefined; statuses?: Status[] | undefined; kpis?: string[] | undefined;
}) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string | undefined>>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState | undefined>();
  const cols: Column<Row>[] = columns.map((c) => ({ key: c, header: c, sortable: true, cell: () => null }));

  return (
    <div>
      <PageHeader title={title} description={description}
        actions={kind === "list" ? <ExportButton<Row> filename={title.toLowerCase().replace(/\s+/g, "-")} columns={[]} getRows={() => []} /> : undefined} />
      {kind === "dashboard" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((k) => <KpiCard key={k} label={k} value="—" hint="No data yet" />)}
          </div>
          <div className="rounded-lg border bg-card shadow-card"><EmptyState icon={Activity} title="No activity yet" description="Recent activity will appear here once records exist." /></div>
        </div>
      )}
      {kind === "list" && (
        <DataTable<Row>
          columns={cols} rows={[]} rowKey={(r) => r.id} total={0} page={page} pageSize={20}
          onPageChange={setPage} sort={sort} onSortChange={setSort}
          emptyTitle={`No ${title.toLowerCase()} yet`} emptyDescription="Records will appear here once the database is connected."
          toolbar={
            <FilterBar
              search={<SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={`Search ${title.toLowerCase()}…`} />}
              filters={statuses.length ? [{ key: "status", label: "Status", options: statuses.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) })) }] : []}
              values={filters} onChange={(k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); }} onReset={() => setFilters({})}
            />
          }
        />
      )}
      {kind === "simple" && <div className="rounded-lg border bg-card shadow-card"><EmptyState title="Coming soon" description="This section will be built in a later phase." /></div>}
    </div>
  );
}
