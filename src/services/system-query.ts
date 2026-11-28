import { queryOptions } from "@tanstack/react-query";
import { getSystemCheck } from "./system.functions";
export const systemQueryOptions = queryOptions({ queryKey: ["system-check"], queryFn: () => getSystemCheck(), staleTime: 0, retry: false });