import { queryOptions } from "@tanstack/react-query";
import { getCurrentAccess } from "./auth.functions";
export const accessQueryOptions = queryOptions({ queryKey: ["account-access"], queryFn: () => getCurrentAccess(), staleTime: 0, retry: false });