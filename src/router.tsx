import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { NotFoundContent } from "@/components/common/NotFound";
import { ErrorState } from "@/components/common/ErrorState";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    defaultNotFoundComponent: NotFoundContent,
    defaultErrorComponent: ({ error, reset }) => (
      <ErrorState message={error instanceof Error ? error.message : "Unexpected error"} onRetry={() => { void router.invalidate(); reset(); }} />
    ),
  });

  return router;
};
