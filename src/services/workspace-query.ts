import { queryOptions } from "@tanstack/react-query";
import { getStaffDashboard, getStaffInvoice, getHandoverContext, getNotifications, notificationSearchSchema } from "./workspace.functions";
export const dashboardOptions = queryOptions({ queryKey: ["staff-dashboard"], queryFn: () => getStaffDashboard(), staleTime: 0 });
export const staffInvoiceOptions = (id: string) => queryOptions({ queryKey: ["staff-invoice", id], queryFn: () => getStaffInvoice({ data: { id } }), staleTime: 0 });
export const handoverOptions = (id: string, mode: "pickup" | "return") => queryOptions({ queryKey: ["handover", mode, id], queryFn: () => getHandoverContext({ data: { id, mode } }), staleTime: 0 });
export const notificationsOptions = (input: unknown) => { const data = notificationSearchSchema.parse(input); return queryOptions({ queryKey: ["notifications", data], queryFn: () => getNotifications({ data }), staleTime: 0 }); };
