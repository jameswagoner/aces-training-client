import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformCertificate } from '@/lib/transformers';
import type { ApiPaginatedResponse, ApiCertificate } from '@/types/api';

/**
 * Fetches the current user's certificates from GET /certificates
 * and transforms them into the camelCase Certificate[] shape.
 */
export function useCertificates() {
  return useQuery({
    queryKey: queryKeys.certificates.list(),
    queryFn: async () => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiCertificate>>('/certificates');
      return response.data.data.map(transformCertificate);
    },
  });
}
