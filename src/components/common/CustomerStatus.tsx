export function CustomerStatus({ status }: { status: string }) {
  const tone = ["active", "available", "approved", "verified", "paid", "completed"].includes(status)
    ? "bg-success-soft text-success"
    : ["pending", "unverified", "overdue", "partially_paid"].includes(status)
      ? "bg-warning-soft text-warning"
      : ["rejected", "cancelled", "void", "suspended", "unavailable"].includes(status)
        ? "bg-danger-soft text-danger"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium capitalize ${tone}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
