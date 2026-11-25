import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { LoadingSkeleton } from "./LoadingSkeleton";

export interface Column<T> { key: string; header: string; cell: (row: T) => ReactNode; sortable?: boolean | undefined; className?: string | undefined }
export interface SortState { key: string; dir: "asc" | "desc" }

/** Presentational, server-driven table: parent owns page/sort and fetches the matching slice. */
export function DataTable<T>({ columns, rows, rowKey, total, page, pageSize, onPageChange, sort, onSortChange, isLoading, error, onRetry, emptyTitle, emptyDescription, toolbar }: {
  columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; total: number; page: number; pageSize: number;
  onPageChange: (page: number) => void; sort?: SortState | undefined; onSortChange?: (s: SortState) => void;
  isLoading?: boolean | undefined; error?: unknown | undefined; onRetry?: () => void; emptyTitle?: string | undefined; emptyDescription?: string | undefined; toolbar?: ReactNode | undefined;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const toggle = (key: string) => onSortChange?.({ key, dir: sort?.key === key && sort.dir === "asc" ? "desc" : "asc" });

  let body: ReactNode;
  if (isLoading) body = <LoadingSkeleton rows={Math.min(pageSize, 6)} />;
  else if (error) body = <ErrorState message={error instanceof Error ? error.message : "Could not load data."} onRetry={onRetry} />;
  else if (rows.length === 0) body = <EmptyState title={emptyTitle ?? "No records found"} description={emptyDescription} />;
  else body = (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            {columns.map((c) => (
              <TableHead key={c.key} className={c.className} aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {c.sortable && onSortChange ? (
                  <button type="button" onClick={() => toggle(c.key)} className="inline-flex items-center gap-1 font-medium hover:text-foreground">
                    {c.header}
                    {sort?.key === c.key ? (sort.dir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />) : <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />}
                  </button>
                ) : c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={rowKey(r)}>{columns.map((c) => <TableCell key={c.key} className={c.className}>{c.cell(r)}</TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-card">
      {toolbar}
      {body}
      <div className="flex flex-col gap-2 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>{total === 0 ? "0 results" : `Showing ${from}–${to} of ${total}`}</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1 || isLoading} onClick={() => onPageChange(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="tabular-nums">Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages || isLoading} onClick={() => onPageChange(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );
}
