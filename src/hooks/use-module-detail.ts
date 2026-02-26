import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformModuleDetail } from '@/lib/transformers';
import type { ApiModuleDetail } from '@/types/api';

/**
 * Fetches a single module's detail from GET /modules/:id and transforms
 * it into the UI TrainingModule shape.
 *
 * The query is disabled when `id` is falsy (empty string / undefined).
 * Video/PDF URLs are NOT included -- use `useSignedUrl` for on-demand
 * signed URL retrieval.
 */
export function useModuleDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.modules.detail(id),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiModuleDetail }>(`/training/modules/${id}`);
      return transformModuleDetail(response.data.data);
    },
    enabled: !!id,
  });
}
