import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformTeamRanking } from '@/lib/transformers';
import type { ApiTeamRankingSummary } from '@/types/api';

/**
 * Fetches the current user's team ranking summary from GET /user/team-ranking
 * and transforms it into the camelCase TeamRanking shape for the dashboard.
 */
export function useTeamRanking() {
  return useQuery({
    queryKey: queryKeys.user.ranking(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiTeamRankingSummary }>('/user/team-ranking');
      return transformTeamRanking(response.data.data);
    },
  });
}
