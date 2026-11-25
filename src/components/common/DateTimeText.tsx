import { formatDateTime } from "@/lib/format";
export function DateTimeText({ value, withTime = true, className }: { value: Date | string | null | undefined; withTime?: boolean | undefined; className?: string | undefined }) {
  if (!value) return <span className={className}>—</span>;
  const d = typeof value === "string" ? new Date(value) : value;
  return <time dateTime={d.toISOString()} className={className}>{formatDateTime(d, withTime)}</time>;
}
