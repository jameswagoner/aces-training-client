import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type { ApiSignedUrlResponse } from '@/types/api';

/**
 * On-demand signed URL fetcher for module video/PDF content.
 *
 * The query starts disabled (`enabled: false`) and only fires on
 * explicit `refetch()` calls. This prevents fetching a signed URL
 * before the user actually needs it, avoiding premature expiry.
 *
 * Video and PDF use separate endpoints:
 *   - Video: GET /training/modules/:id/video-url?step=...
 *   - PDF:   GET /training/modules/:id/pdf-url?step=...
 *
 * Both endpoints return { data: { url, expiresAt, ttlSeconds } }.
 *
 * staleTime is set to 2 minutes (shorter than the assumed 5-15 min
 * signed URL TTL) so a cached URL is reused within that window.
 */
export function useSignedUrl(moduleId: string, type: 'video' | 'pdf', step?: string) {
  const endpoint = type === 'video' ? 'video-url' : 'pdf-url';

  return useQuery({
    queryKey: queryKeys.modules.signedUrl(moduleId, type),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiSignedUrlResponse }>(
        `/training/modules/${moduleId}/${endpoint}`,
        { params: step ? { step } : undefined }
      );
      return response.data.data.url;
    },
    enabled: false,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
  });
}
