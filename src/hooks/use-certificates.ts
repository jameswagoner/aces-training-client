import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformCertificate } from '@/lib/transformers';
import type { ApiPaginatedResponse, ApiCertificate } from '@/types/api';
import type { Certificate } from '@/types/training';

/**
 * Fetches the current user's certificates from GET /certificates
 * and transforms them into the camelCase Certificate[] shape.
 *
 * Used by DashboardPage for a simple first-page fetch.
 */
export function useCertificates() {
  return useQuery({
    queryKey: queryKeys.certificates.list(),
    queryFn: async () => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiCertificate>>('/training/certificates');
      return response.data.data.map(transformCertificate);
    },
  });
}

/**
 * Fetches a paginated list of certificates using useInfiniteQuery.
 * Each page is transformed from snake_case API items to camelCase
 * Certificate objects.
 *
 * Uses prefix-matched query key so invalidating certificates.all()
 * clears both this and the simple useCertificates cache.
 *
 * Used by ProfilePage for scrollable certificate list with
 * load-more pagination.
 */
export function usePaginatedCertificates() {
  return useInfiniteQuery<{
    certificates: Certificate[];
    meta: ApiPaginatedResponse<unknown>['meta'];
  }>({
    queryKey: queryKeys.certificates.list({ page: undefined }),
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiCertificate>>(
        '/training/certificates',
        { params: { page: pageParam } }
      );
      return {
        certificates: response.data.data.map(transformCertificate),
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
