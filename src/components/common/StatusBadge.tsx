import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const STATUSES = ["pending","approved","rejected","cancelled","active","overdue","returned","completed","available","rented","maintenance","unavailable"] as const;
export type Status = (typeof STATUSES)[number];

const badge = cva("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap", {
  variants: {
    tone: {
      warning: "bg-warning-soft text-warning",
      success: "bg-success-soft text-success",
      danger: "bg-danger-soft text-danger",
      info: "bg-info-soft text-primary",
      neutral: "bg-neutral-soft text-muted-foreground",
      navy: "bg-secondary text-navy",
    },
  },
});
const TONE: Record<Status, "warning" | "success" | "danger" | "info" | "neutral" | "navy"> = {
  pending: "warning", approved: "success", rejected: "danger", cancelled: "neutral",
  active: "info", overdue: "danger", returned: "navy", completed: "success",
  available: "success", rented: "info", maintenance: "warning", unavailable: "neutral",
};
export function StatusBadge({ status, className }: { status: Status; className?: string | undefined }) {
  return (
    <span className={cn(badge({ tone: TONE[status] }), className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  );
}
