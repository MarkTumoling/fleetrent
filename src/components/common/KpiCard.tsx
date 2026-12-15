import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
export function KpiCard({ label, value, hint, icon: Icon, loading }: { label: string; value: ReactNode; hint?: string | undefined; icon?: LucideIcon | undefined; loading?: boolean | undefined }) {
  return (
    <div className="rounded-lg border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon && <span className="fr-kpi-icon flex h-9 w-9 items-center justify-center rounded-xl"><Icon className="fr-kpi-icon-svg h-[18px] w-[18px]" /></span>}
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{loading ? <Skeleton className="h-8 w-24" /> : value}</div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
