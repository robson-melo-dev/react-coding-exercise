import { useQuery } from '@tanstack/react-query';
import { fetchLaunch } from '../api/launchLibrary';
import { queryKeys } from '../api/queryKeys';

/** One launch, for the ticket screen. */
export default function useLaunch(id) {
  const query = useQuery({
    queryKey: queryKeys.launch(id),
    queryFn: () => fetchLaunch(id),
    enabled: Boolean(id),
  });

  return {
    launch: query.data,
    isLoading: query.isPending,
    error: query.error,
  };
}
