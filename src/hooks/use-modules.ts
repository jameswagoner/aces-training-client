import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformModuleListItem } from '@/lib/transformers';
import type { ApiPaginatedResponse, ApiModuleListItem } from '@/types/api';
import type { TrainingModule } from '@/types/training';

interface UseModulesParams {
  status?: string;
}

/**
 * Fetches a paginated, filterable list of training modules using
 * useInfiniteQuery. Each page is transformed from snake_case API items
 * to camelCase TrainingModule objects.
 *
 * The status param is included in the query key so each filter value
 * gets its own cache entry.
 */
export function useModules(params?: UseModulesParams) {
  return useInfiniteQuery<{
    modules: TrainingModule[];
    meta: ApiPaginatedResponse<unknown>['meta'];
  }>({
    queryKey: queryKeys.modules.list(params),
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiModuleListItem>>('/training/modules', {
        params: { page: pageParam, status: params?.status },
      });
      return {
        modules: response.data.data.map(transformModuleListItem),
        meta: response.data.meta,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.current_page >= lastPage.meta.last_page) {
        return undefined;
      }
      return lastPage.meta.current_page + 1;
    },
  });
}

/**
 * Fetches the first page of modules for the dashboard (no filter, no pagination).
 * Uses a simple useQuery instead of useInfiniteQuery.
 */
export function useDashboardModules() {
  return useQuery({
    queryKey: queryKeys.modules.list(),
    queryFn: async () => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiModuleListItem>>('/training/modules', {
        params: { page: 1 },
      });
      return {
        modules: response.data.data.map(transformModuleListItem),
        meta: response.data.meta,
      };
    },
  });
}
