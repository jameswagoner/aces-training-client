/**
 * Centralized Query Key Hierarchy for TanStack Query
 *
 * Factory functions return `as const` tuples for type-safe query keys.
 * TanStack Query v5 uses prefix matching, so invalidating
 * queryKeys.modules.all() invalidates all module queries.
 *
 * Usage:
 *   queryClient.invalidateQueries({ queryKey: queryKeys.modules.all() })
 *   useQuery({ queryKey: queryKeys.modules.detail(id), ... })
 */

export const queryKeys = {
  modules: {
    all: () => ['modules'] as const,
    list: (params?: { page?: number; status?: string }) =>
      ['modules', 'list', params] as const,
    detail: (id: string) => ['modules', 'detail', id] as const,
    signedUrl: (id: string, type: 'video' | 'pdf') =>
      ['modules', 'signed-url', id, type] as const,
  },
  user: {
    all: () => ['user'] as const,
    profile: () => ['user', 'profile'] as const,
    ranking: () => ['user', 'ranking'] as const,
  },
  certificates: {
    all: () => ['certificates'] as const,
    list: (params?: { page?: number }) =>
      ['certificates', 'list', params] as const,
  },
  safety: {
    all: () => ['safety'] as const,
    references: () => ['safety', 'references'] as const,
    documents: () => ['safety', 'documents'] as const,
    emergencyContacts: () => ['safety', 'emergency-contacts'] as const,
  },
} as const;
