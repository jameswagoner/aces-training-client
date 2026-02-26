import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

interface SubmitFormParams {
  responses: Record<string, unknown>;
  photos: File[];
}

/**
 * Submits a module form with optional photo attachments via
 * POST /modules/:moduleId/form-submit as multipart/form-data.
 *
 * Text fields (JSON-serialized responses) are appended first,
 * followed by photo files under the `photos[]` key.
 *
 * Axios auto-detects FormData and sets the multipart Content-Type
 * header with the correct boundary -- do NOT set it manually.
 */
export function useSubmitForm(moduleId: string) {
  return useMutation({
    mutationFn: async ({ responses, photos }: SubmitFormParams) => {
      const formData = new FormData();

      // Text fields first
      formData.append('responses', JSON.stringify(responses));

      // Photo files
      photos.forEach((file) => formData.append('photos[]', file));

      const response = await apiClient.post(
        `/training/modules/${moduleId}/form-submit`,
        formData
      );
      return response.data;
    },
  });
}
