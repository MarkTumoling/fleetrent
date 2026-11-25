import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toCsv } from "@/lib/format";

export interface CsvColumn<T> { header: string; value: (row: T) => string | number | null | undefined }
export function ExportButton<T>({ filename, columns, getRows, label = "Export CSV" }: {
  filename: string; columns: CsvColumn<T>[]; getRows: () => T[] | Promise<T[]>; label?: string | undefined;
}) {
  const run = async () => {
    try {
      const rows = await getRows();
      if (!rows.length) { toast.info("There is nothing to export yet"); return; }
      const csv = toCsv(columns.map((c) => c.header), rows.map((r) => columns.map((c) => c.value(r))));
      const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url; a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`; a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} rows`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    }
  };
  return <Button variant="outline" size="sm" onClick={run}><Download className="h-4 w-4" />{label}</Button>;
}
