import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export interface FilterDef { key: string; label: string; options: { value: string; label: string }[] }
const ALL = "__all";
export function FilterBar({ search, filters = [], values = {}, onChange, onReset, actions }: {
  search?: ReactNode | undefined; filters?: FilterDef[] | undefined; values?: Record<string, string | undefined>;
  onChange?: (key: string, value: string | undefined) => void; onReset?: () => void; actions?: ReactNode | undefined;
}) {
  const active = Object.values(values).some(Boolean);
  return (
    <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
      {search && <div className="w-full lg:max-w-xs">{search}</div>}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {filters.map((f) => (
          <Select key={f.key} value={values[f.key] ?? ALL} onValueChange={(v) => onChange?.(f.key, v === ALL ? undefined : v)}>
            <SelectTrigger className="fr-filter-select-trigger h-10 w-full sm:w-44" aria-label={f.label}><SelectValue placeholder={f.label} /></SelectTrigger>
            <SelectContent className="fr-filter-select-content">
              <SelectItem className="fr-filter-select-item" value={ALL}>All {f.label.toLowerCase()}</SelectItem>
              {f.options.map((o) => <SelectItem className="fr-filter-select-item" key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        ))}
        {active && onReset && <Button variant="ghost" size="sm" onClick={onReset}>Reset</Button>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
