import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type {
  ApiSafetyReference,
  ApiSafetyDocument,
  ApiEmergencyContact,
} from '@/types/api';

/**
 * Fetches safety references from GET /safety/references.
 * Returns ApiSafetyReference[] (id, title, description, category) --
 * simple enough for direct UI use without transformation.
 */
export function useSafetyReferences() {
  return useQuery({
    queryKey: queryKeys.safety.references(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiSafetyReference[] }>(
        '/training/safety/references'
      );
      return response.data.data;
    },
  });
}

/**
 * Fetches safety documents from GET /safety/documents.
 * Each document has a `file_url` (signed URL for download).
 */
export function useSafetyDocuments() {
  return useQuery({
    queryKey: queryKeys.safety.documents(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiSafetyDocument[] }>(
        '/training/safety/documents'
      );
      return response.data.data;
    },
  });
}

/**
 * Fetches emergency contacts from GET /safety/emergency-contacts.
 * Returns ApiEmergencyContact[] (id, name, role, phone, email).
 */
export function useEmergencyContacts() {
  return useQuery({
    queryKey: queryKeys.safety.emergencyContacts(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: ApiEmergencyContact[] }>(
        '/training/safety/emergency-contacts'
      );
      return response.data.data;
    },
  });
}
