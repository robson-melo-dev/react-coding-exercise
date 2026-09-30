import { QueryClient } from '@tanstack/react-query';

/**
 * Created once at module scope so the cache survives re-renders and is shared
 * by every screen.
 *
 * The settings are not taste, they are the rate-limit budget: Launch Library 2
 * allows roughly 15 anonymous requests per hour per IP. Launch data is
 * historical and does not change during a session, so nothing is ever refetched
 * — re-sorting to an order already seen, coming back from a ticket, or
 * re-running a search all resolve from cache. Retrying a 429 would only deepen
 * the throttle.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});
