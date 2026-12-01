import { queryOptions } from "@tanstack/react-query";
import { operationListSchema } from "@/lib/schemas";
import type { OperationKind } from "@/lib/operations";
import { getOperations, getMaintenanceRecord } from "./operations.functions";

export function operationsQueryOptions(kind: OperationKind, options: {
  search?: string; status?: string; page?: number;
  sort?: "reference" | "date" | "status" | "amount"; direction?: "asc" | "desc";
} = {}) {
  const data = operationListSchema.parse({ kind, ...options });
  return queryOptions({ queryKey: ["operations", data], queryFn: () => getOperations({ data }), staleTime: 0 });
}
export const maintenanceRecordQueryOptions = (id: string) => queryOptions({
  queryKey: ["maintenance-record", id], queryFn: () => getMaintenanceRecord({ data: { id } }), staleTime: 0,
});