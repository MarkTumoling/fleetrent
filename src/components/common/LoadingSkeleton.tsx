import { Skeleton } from "@/components/ui/skeleton";
export function LoadingSkeleton({ rows = 5, variant = "table" }: { rows?: number | undefined; variant?: "table" | "cards" | "text" | undefined }) {
  if (variant === "cards")
    return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)}</div>;
  if (variant === "text")
    return <div className="space-y-2">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-4" style={{ width: `${90 - i * 10}%` }} />)}</div>;
  return <div className="space-y-2 p-4" aria-busy="true">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>;
}
