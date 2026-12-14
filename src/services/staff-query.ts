import { queryOptions } from "@tanstack/react-query";
import { customerListSchema, inspectionListSchema, userListSchema } from "@/lib/schemas";
import type { z } from "zod";
import {
  listCustomers,
  listInspections,
  getInspectionItems,
  getReports,
  listUsers,
  getSettings,
  getCustomerLicensePreview,
} from "./staff.functions";

export const customerLicensePreviewOptions = (id: string) =>
  queryOptions({
    queryKey: ["staff", "customer-license-preview", id],
    queryFn: () => getCustomerLicensePreview({ data: { id } }),
    staleTime: 45_000,
  });
export const customersQueryOptions = (input: z.input<typeof customerListSchema>) => {
  const data = customerListSchema.parse(input);
  return queryOptions({
    queryKey: ["staff", "customers", data],
    queryFn: () => listCustomers({ data }),
    staleTime: 0,
  });
};
export const inspectionsQueryOptions = (input: z.input<typeof inspectionListSchema>) => {
  const data = inspectionListSchema.parse(input);
  return queryOptions({
    queryKey: ["staff", "inspections", data],
    queryFn: () => listInspections({ data }),
    staleTime: 0,
  });
};
export const inspectionItemsQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["staff", "inspection-items", id],
    queryFn: () => getInspectionItems({ data: { id } }),
    staleTime: 0,
  });
export const reportsQueryOptions = queryOptions({
  queryKey: ["staff", "reports"],
  queryFn: () => getReports(),
  staleTime: 0,
});
export const usersQueryOptions = (input: z.input<typeof userListSchema>) => {
  const data = userListSchema.parse(input);
  return queryOptions({
    queryKey: ["staff", "users", data],
    queryFn: () => listUsers({ data }),
    staleTime: 0,
  });
};
export const settingsQueryOptions = queryOptions({
  queryKey: ["staff", "settings"],
  queryFn: () => getSettings(),
  staleTime: 0,
});
