export function CustomerStatus({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const tone = ["active", "available", "approved", "verified", "paid", "completed"].includes(normalized)
    ? "bg-success-soft text-success"
    : ["pending", "unverified", "overdue", "partially_paid"].includes(normalized)
      ? "bg-warning-soft text-warning"
      : ["rejected", "cancelled", "void", "suspended", "unavailable"].includes(normalized)
        ? "bg-danger-soft text-danger"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`fr-customer-status fr-customer-status--${normalized.replaceAll("_", "-")} inline-flex rounded-md px-2.5 py-1 text-xs font-medium capitalize ${tone}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
