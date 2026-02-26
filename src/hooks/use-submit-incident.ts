import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ApiIncidentType } from '@/types/api';

interface SubmitIncidentParams {
  type: ApiIncidentType;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  occurred_at: string;
  location?: string | null;
  latitude: number | null;
  longitude: number | null;
  photos: File[];
}

/**
 * Submits an incident report with optional photo attachments via
 * POST /training/incidents as multipart/form-data.
 *
 * Text fields are appended first (type, title, description, severity,
 * occurred_at), then optional location and geolocation (latitude/longitude
 * as strings), then photo files under the `photos[]` key.
 *
 * Axios auto-detects FormData and sets the multipart Content-Type
 * header with the correct boundary -- do NOT set it manually.
 */
export function useSubmitIncident() {
  return useMutation({
    mutationFn: async ({
      type,
      title,
      description,
      severity,
      occurred_at,
      location,
      latitude,
      longitude,
      photos,
    }: SubmitIncidentParams) => {
      const formData = new FormData();

      // Text fields first
      formData.append('type', type);
      formData.append('title', title);
      formData.append('description', description);
      formData.append('severity', severity);
      formData.append('occurred_at', occurred_at);

      // Optional location
      if (location) {
        formData.append('location', location);
      }

      // Optional geolocation
      if (latitude !== null) {
        formData.append('latitude', String(latitude));
      }
      if (longitude !== null) {
        formData.append('longitude', String(longitude));
      }

      // Photo files
      photos.forEach((file) => formData.append('photos[]', file));

      const response = await apiClient.post('/training/incidents', formData);
      return response.data;
    },
  });
}
