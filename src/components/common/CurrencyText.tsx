import { formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
export function CurrencyText({ value, className }: { value: number | null | undefined; className?: string | undefined }) {
  return <span className={cn("tabular-nums", className)}>{value == null ? "—" : formatPHP(value)}</span>;
}
