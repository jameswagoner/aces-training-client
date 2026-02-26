import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformUserProfile } from '@/lib/transformers';
import type { ApiUserProfile } from '@/types/api';

/**
 * Fetches the current user's profile from GET /users/me and transforms
 * it into the camelCase UserProfile shape used by UI components.
 */
export function useProfile() {
  return useQuery({
    queryKey: queryKeys.user.profile(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiUserProfile }>('/users/me');
      return transformUserProfile(response.data.data);
    },
  });
}
