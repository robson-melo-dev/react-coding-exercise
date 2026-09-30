import { useInfiniteQuery } from '@tanstack/react-query';
import { PAGE_SIZE, fetchLaunches } from '../api/launchLibrary';
import { queryKeys } from '../api/queryKeys';

/**
 * The launches table, paged by `offset`. Pages accumulate rather than replace,
 * which is what "Load More" needs; changing the search term or the ordering
 * starts a new query and so resets to the first page on its own.
 */
export default function useLaunches({ search, ordering }) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.launches({ search, ordering }),
    queryFn: ({ pageParam = 0 }) =>
      fetchLaunches({ search, ordering, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((total, page) => total + page.launches.length, 0);
      return loaded < lastPage.count ? loaded : undefined;
    },
  });

  const launches = query.data?.pages.flatMap((page) => page.launches) ?? [];

  return {
    launches,
    total: query.data?.pages[0]?.count ?? 0,
    isLoading: query.isPending,
    isLoadingMore: query.isFetchingNextPage,
    error: query.error,
    hasMore: query.hasNextPage,
    loadMore: query.fetchNextPage,
  };
}
