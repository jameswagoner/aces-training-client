# Phase 9: Dashboard and Training List - Research

**Researched:** 2026-02-25
**Domain:** React Query data fetching, pagination, API-to-UI wiring for dashboard and training list pages
**Confidence:** HIGH

## Summary

Phase 9 replaces mock data in DashboardPage and TrainingPage with live API data using the React Query infrastructure established in Phases 6-8. The core work is creating new query hooks (profile, ranking, module list, certificates) and rewiring two page components. The dashboard needs three API calls (profile, ranking, modules + certificates) and the training page needs a paginated module list with status filtering.

The existing codebase provides all the building blocks: `apiClient` for HTTP requests, `queryKeys` with pre-defined key factories for every needed query, `transformers` for API-to-UI type conversion, and established hook patterns in `use-module-detail.ts` and `use-module-mutations.ts`. The pattern is clear and consistent -- each hook wraps `useQuery` or `useInfiniteQuery`, fetches via `apiClient`, transforms with the appropriate function, and uses the matching `queryKeys` factory.

The pagination requirement (DASH-06) is the most architecturally significant decision. The ACETrakx API returns Laravel-style paginated responses (`{ data, links, meta }`) with `meta.current_page` and `meta.last_page`. TanStack Query v5's `useInfiniteQuery` is the standard approach for "load more" pagination on mobile, which fits the mobile-first design of this app.

**Primary recommendation:** Create four hook files (useProfile, useTeamRanking, useModules, useCertificates) following the established pattern, then refactor DashboardPage and TrainingPage to consume these hooks instead of mock data. Use `useInfiniteQuery` for the paginated module list with a "Load More" button rather than traditional page number navigation.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | Dashboard displays user profile from API with real training stats | `useProfile` hook wrapping `useQuery` with `queryKeys.user.profile()`, fetching `GET /users/me` and transforming via `transformUserProfile`. AuthContext already has user data from session bootstrap, but a dedicated query ensures fresh data. |
| DASH-02 | Dashboard displays team ranking from API | `useTeamRanking` hook wrapping `useQuery` with `queryKeys.user.ranking()`, fetching `GET /user/team-ranking`. New transformer function needed for `ApiTeamRanking` response. |
| DASH-03 | Dashboard displays active modules from paginated API response | Reuse `useModules` hook with a status filter param (e.g., `status: 'active'` or filter client-side from first page). Active modules = status in `['pending', 'in_progress', 'overdue']`. Dashboard only needs first page (up to 4 modules). |
| DASH-04 | Dashboard displays recent certificates from API | `useCertificates` hook wrapping `useQuery` with `queryKeys.certificates.list()`, fetching `GET /certificates` and transforming via `transformCertificate`. Dashboard shows most recent (first page). |
| DASH-05 | Training page lists all modules from paginated API with status filtering | `useModules` hook with `useInfiniteQuery`, status filter as query parameter sent to API. Server-side filtering via `?status=pending` etc. Query key includes filter params for automatic cache separation. |
| DASH-06 | Training page supports pagination (load more or page navigation) | `useInfiniteQuery` with `getNextPageParam` reading `meta.last_page` vs `meta.current_page`. Mobile-first "Load More" button using `fetchNextPage()` / `hasNextPage` / `isFetchingNextPage`. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @tanstack/react-query | ^5.83.0 | Data fetching, caching, pagination | Already installed and used in Phases 6-8 |
| axios | ^1.13.5 | HTTP client with interceptors | Already configured as `apiClient` in `src/lib/api-client.ts` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| framer-motion | ^12.23.25 | Page animations | Already used in DashboardPage and TrainingPage |
| lucide-react | ^0.462.0 | Icons | Already used throughout the app |
| sonner | ^1.7.4 | Toast notifications | For error feedback on failed fetches |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `useInfiniteQuery` for pagination | `useQuery` with page state + `keepPreviousData` | Traditional pagination with page numbers; `useInfiniteQuery` is better for mobile "load more" UX |
| Dedicated `useProfile` hook | AuthContext `user` object only | AuthContext user data is set at login/bootstrap and may become stale; a dedicated query ensures fresh profile stats |

**Installation:**
```bash
# No new packages needed -- all dependencies already installed
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── hooks/
│   ├── use-profile.ts         # NEW: useProfile query hook
│   ├── use-team-ranking.ts    # NEW: useTeamRanking query hook
│   ├── use-modules.ts         # NEW: useModules infinite query hook
│   ├── use-certificates.ts    # NEW: useCertificates query hook
│   ├── use-module-detail.ts   # Existing (Phase 8)
│   ├── use-signed-url.ts      # Existing (Phase 8)
│   └── use-module-mutations.ts # Existing (Phase 8)
├── lib/
│   ├── transformers.ts        # MODIFY: add team ranking transformer
│   ├── query-keys.ts          # Existing (already has all needed keys)
│   └── api-client.ts          # Existing (no changes)
├── pages/
│   ├── DashboardPage.tsx      # MODIFY: replace mock data with hooks
│   └── TrainingPage.tsx       # MODIFY: replace mock data with hooks + pagination
└── types/
    └── api.ts                 # Existing (already has ApiTeamRanking)
```

### Pattern 1: Query Hook Pattern (established in Phase 8)
**What:** Each API endpoint gets a dedicated hook file exporting a single custom hook that wraps `useQuery`
**When to use:** For every API fetch that a page component needs
**Example:**
```typescript
// Source: Established pattern from src/hooks/use-module-detail.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformUserProfile } from '@/lib/transformers';
import type { ApiUserProfile } from '@/types/api';

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.user.profile(),
    queryFn: async () => {
      const response = await apiClient.get<ApiUserProfile>('/users/me');
      return transformUserProfile(response.data);
    },
  });
}
```

### Pattern 2: Infinite Query for Paginated Module List
**What:** `useInfiniteQuery` wraps the paginated `/modules` endpoint, accumulating pages as the user scrolls/loads more
**When to use:** For the training page module list (DASH-05, DASH-06)
**Example:**
```typescript
// Source: TanStack Query v5 docs - infinite queries pattern
import { useInfiniteQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformModuleListItem } from '@/lib/transformers';
import type { ApiPaginatedResponse, ApiModuleListItem } from '@/types/api';

interface UseModulesParams {
  status?: string;
}

export function useModules(params?: UseModulesParams) {
  return useInfiniteQuery({
    queryKey: queryKeys.modules.list(params),
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiModuleListItem>>(
        '/modules',
        { params: { page: pageParam, status: params?.status } }
      );
      return {
        modules: response.data.data.map(transformModuleListItem),
        meta: response.data.meta,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.current_page >= lastPage.meta.last_page) {
        return undefined; // no more pages
      }
      return lastPage.meta.current_page + 1;
    },
  });
}
```

### Pattern 3: Dashboard Consumes User from AuthContext + Fresh Profile Query
**What:** The dashboard uses `useAuth()` for the user's name (instant, available from login) but also fetches fresh profile stats via `useProfile()` for accurate completed/total counts
**When to use:** When AuthContext has user data from login but you need up-to-date stats
**Example:**
```typescript
// DashboardPage.tsx
const { user } = useAuth(); // user.name from login -- immediate
const { data: profile } = useProfile(); // fresh stats from /users/me

// Use profile data when available, fallback to auth context user
const displayName = profile?.name ?? user?.name ?? '';
const completedModules = profile?.completedModules ?? user?.completedModules ?? 0;
const totalModules = profile?.totalModules ?? user?.totalModules ?? 0;
```

### Pattern 4: Status Filter with Query Key Separation
**What:** The training page filter buttons change a `status` state variable. That state flows into the `useModules` hook params, which become part of the query key. TanStack Query automatically caches each filter combination separately.
**When to use:** When filters should produce different cached query results
**Example:**
```typescript
const [activeFilter, setActiveFilter] = useState('All');

// Map UI filter labels to API status values
const statusParam = activeFilter === 'All' ? undefined
  : activeFilter === 'In Progress' ? 'in_progress'
  : activeFilter === 'Not Started' ? 'pending'
  : activeFilter === 'Complete' ? 'complete'
  : activeFilter === 'Overdue' ? 'overdue'
  : undefined;

const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useModules({
  status: statusParam,
});
```

### Anti-Patterns to Avoid
- **Client-side filtering of all modules:** Do NOT fetch all modules and filter in JavaScript. The API supports `?status=` parameter -- use server-side filtering to reduce payload size and leverage the paginated response.
- **Calling fetchNextPage on mount:** The initial page is fetched automatically. Only call `fetchNextPage()` in response to user action (button click).
- **Ignoring `isPlaceholderData`:** When changing filters, the query key changes. Without `placeholderData: keepPreviousData`, the UI will flash to loading state. For infinite queries, this is less of an issue since the entire data object resets on filter change, which is the expected behavior (new filter = new list).
- **Duplicating user profile data:** Don't make the DashboardPage fetch user profile separately if it can use the AuthContext user. However, AuthContext data may be stale (set at login), so a background `useProfile` query that updates is the correct approach. Use AuthContext as the initial/fallback and let the query provide fresh data.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Paginated data accumulation | Manual page state + array concatenation | `useInfiniteQuery` with `data.pages.flatMap()` | Handles cache invalidation, refetching, deduplication automatically |
| Previous data during filter change | Manual `previousData` state | `placeholderData: keepPreviousData` (if using `useQuery`) | Race condition free, handles concurrent requests |
| Cache invalidation across pages | Manual state updates when module completes | `queryClient.invalidateQueries({ queryKey: queryKeys.modules.all() })` | Already implemented in `useCompleteModule` (Phase 8) |
| Loading state management | Manual `isLoading` / `isError` state | TanStack Query's `isLoading` / `isPending` / `isFetchingNextPage` | Covers all edge cases (initial, refetch, next page, error) |

**Key insight:** All the hard pagination and caching problems are already solved by TanStack Query. The implementation work is wiring existing infrastructure (apiClient, queryKeys, transformers) to new hooks, then replacing mock data imports in page components.

## Common Pitfalls

### Pitfall 1: Stale Filter Data After Module Completion
**What goes wrong:** User completes a module on the detail page, navigates back to training list. The list still shows the old status because the infinite query pages are cached.
**Why it happens:** `useCompleteModule` invalidates `queryKeys.modules.all()` which should trigger refetch, but infinite queries re-fetch all pages which can be slow.
**How to avoid:** This is already handled -- `useCompleteModule` in Phase 8 invalidates `queryKeys.modules.all()` which is the prefix of `queryKeys.modules.list(params)`. TanStack Query v5 prefix matching ensures all module list queries are invalidated. The refetch happens automatically when the training page mounts. Accept that all pages will refetch.
**Warning signs:** Module status not updating after completion on the training list.

### Pitfall 2: Infinite Query Key Must Include Filter Params
**What goes wrong:** Changing the status filter shows data from the previous filter.
**Why it happens:** If the query key doesn't include the filter params, TanStack Query reuses the cached data for all filter values.
**How to avoid:** The existing `queryKeys.modules.list(params)` factory already includes params in the key: `['modules', 'list', params]`. This naturally creates separate cache entries per filter combination. Ensure the `params` object passed to `queryKeys.modules.list()` matches exactly what's passed to `useModules()`.
**Warning signs:** Changing filter buttons doesn't trigger a new API request.

### Pitfall 3: Dashboard Active Modules Query Conflicts with Training Page
**What goes wrong:** Dashboard and training page both use `useModules` but with different params. Navigating between them causes unexpected refetches or stale data.
**Why it happens:** If both use the same query key, they share cache. If they use different keys (different params), they are independent.
**How to avoid:** For the dashboard, either (a) use a simple `useQuery` to fetch the first page with no filter (simpler), or (b) use `useModules` with specific params that differ from the training page. Option (a) is simpler since the dashboard only needs the first page and can client-side filter for active modules. The `queryKeys.modules.list()` without params is the dashboard query; `queryKeys.modules.list({ status: 'pending' })` etc. are training page queries. Both are invalidated by `queryKeys.modules.all()`.
**Warning signs:** Dashboard showing training page's filtered data or vice versa.

### Pitfall 4: Flattening Infinite Query Pages for Rendering
**What goes wrong:** Treating `data` from `useInfiniteQuery` as a flat array, leading to TypeScript errors or rendering issues.
**Why it happens:** `useInfiniteQuery` returns `data.pages` which is an array of page results, not a flat array of items.
**How to avoid:** Always flatten with `data.pages.flatMap(page => page.modules)` before passing to the rendering loop. Do this in a `useMemo` or inline.
**Warning signs:** TypeScript errors about `pages` property, or rendering only the first page of data.

### Pitfall 5: Search Filtering Strategy
**What goes wrong:** Adding client-side search on top of server-side paginated data only searches the loaded pages, not all modules.
**Why it happens:** The client only has access to the pages that have been fetched, not the entire dataset.
**How to avoid:** For the training page search, there are two approaches: (a) send search as a query param to the API (`?search=crane`), or (b) keep search client-side but only filter the loaded pages. The API_REQUIREMENTS.md shows the API supports a `search` query parameter. Use server-side search by including it in the query params and query key. When the search term changes, the query refetches from page 1.
**Warning signs:** Search results only showing results from loaded pages, missing results from unloaded pages.

## Code Examples

Verified patterns from the existing codebase and official documentation:

### Consuming useInfiniteQuery in TrainingPage
```typescript
// Flattening pages for rendering
const modules = data?.pages.flatMap(page => page.modules) ?? [];
const totalCount = data?.pages[0]?.meta.total ?? 0;

// Load More button
{hasNextPage && (
  <Button
    onClick={() => fetchNextPage()}
    disabled={isFetchingNextPage}
  >
    {isFetchingNextPage ? 'Loading...' : 'Load More'}
  </Button>
)}
```

### Team Ranking Transformer
```typescript
// New transformer needed in src/lib/transformers.ts
// The API response shape (ApiTeamRanking) is already defined in src/types/api.ts
// but we need a UI type and transformer

// API response for GET /user/team-ranking based on API_REQUIREMENTS.md:
// { position: number, totalTeamMembers: number, videosWatched: number }
//
// However, ApiTeamRanking in types/api.ts is defined as a team member record:
// { id, name, avatar_url, completed_modules, rank }
//
// The dashboard uses: position, totalTeammates, videosWatched
// This is a MISMATCH that needs resolution during planning.
// The simplest approach: define a new ApiTeamRankingResponse type
// or use the raw response directly since it's simple enough.
```

### Dashboard Module Fetching (Simple First Page)
```typescript
// For dashboard, use a regular useQuery (not infinite) since we only need first page
export function useDashboardModules() {
  return useQuery({
    queryKey: queryKeys.modules.list(),
    queryFn: async () => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiModuleListItem>>(
        '/modules',
        { params: { page: 1 } }
      );
      return {
        modules: response.data.data.map(transformModuleListItem),
        meta: response.data.meta,
      };
    },
  });
}
```

### Certificates Hook
```typescript
export function useCertificates() {
  return useQuery({
    queryKey: queryKeys.certificates.list(),
    queryFn: async () => {
      const response = await apiClient.get<ApiPaginatedResponse<ApiCertificate>>(
        '/certificates'
      );
      return response.data.data.map(transformCertificate);
    },
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `keepPreviousData` option | `placeholderData: keepPreviousData` import | TanStack Query v5 | Must use import from `@tanstack/react-query` if using `useQuery` with pagination |
| `getNextPageParam(lastPage, allPages)` | `getNextPageParam(lastPage, allPages, lastPageParam, allPageParams)` | TanStack Query v5 | Additional parameters available for page param calculation |
| No `initialPageParam` required | `initialPageParam` is required for `useInfiniteQuery` | TanStack Query v5 | Must explicitly set starting page (e.g., `1`) |
| `isLoading` meant first load | `isPending` replaces `isLoading` for no-data state | TanStack Query v5 | Use `isPending` for initial loading, `isFetching` for any background fetch |

**Deprecated/outdated:**
- `keepPreviousData` as a direct option: Replaced by `placeholderData: keepPreviousData` function import
- `isLoading` for initial load detection: Use `isPending` (no data yet) or `isLoading` (which is `isPending && isFetching`)

## Open Questions

1. **Team Ranking API Response Shape**
   - What we know: `ApiTeamRanking` in `src/types/api.ts` is defined as `{ id, name, avatar_url, completed_modules, rank }` which looks like a team member record. `API_REQUIREMENTS.md` says the response is `{ position, totalTeamMembers, videosWatched }` which is a summary.
   - What's unclear: Which shape does the actual ACETrakx API return for `GET /user/team-ranking`?
   - Recommendation: The dashboard currently uses `position`, `totalTeammates`, and `videosWatched`. Define a new `ApiTeamRankingSummary` interface matching what the dashboard needs, or use the existing `ApiTeamRanking` if the API returns an array of team members with the current user's rank embedded. During implementation, align with whichever shape the API actually returns. Use the `API_REQUIREMENTS.md` shape as the primary guide since it was written to describe the dashboard's needs.

2. **Certificates Pagination**
   - What we know: `queryKeys.certificates.list(params?)` accepts optional page params, suggesting the API returns paginated certificates.
   - What's unclear: Does the dashboard need paginated certificates or just the most recent few?
   - Recommendation: For the dashboard sidebar, fetch the first page (no pagination needed -- just show what comes back). Paginated certificate listing is a Phase 10 concern (profile page, SAFE-05).

3. **Dashboard vs Training Page Module Query Separation**
   - What we know: Both pages need module data but with different requirements (dashboard: first page active modules; training: all pages with filter).
   - What's unclear: Should they share the same hook or have separate hooks?
   - Recommendation: Use a shared `useModules` hook that supports optional params (status, page). The dashboard calls it with no filter and only uses the first page. The training page uses `useInfiniteQuery` variant. Alternatively, the dashboard can use a simple `useQuery` for the first page while the training page uses `useInfiniteQuery`. The key distinction: dashboard = `useQuery` (single page), training = `useInfiniteQuery` (multi-page). Both use the same `queryKeys.modules.list(params)` factory but with different params, creating separate cache entries.

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `src/lib/query-keys.ts` -- pre-defined key factories for all needed queries
- Codebase analysis: `src/lib/transformers.ts` -- existing transformer functions for modules, profile, certificates
- Codebase analysis: `src/types/api.ts` -- API response types including `ApiPaginatedResponse`, `ApiTeamRanking`, `ApiCertificate`
- Codebase analysis: `src/hooks/use-module-detail.ts` -- established hook pattern for this project
- Codebase analysis: `src/hooks/use-module-mutations.ts` -- cache invalidation pattern with `queryKeys`
- Codebase analysis: `src/contexts/AuthContext.tsx` -- user profile available from auth context
- Codebase analysis: `src/pages/DashboardPage.tsx` -- current mock data usage to replace
- Codebase analysis: `src/pages/TrainingPage.tsx` -- current mock data usage + filter UI to preserve
- [TanStack Query v5 Infinite Queries](https://tanstack.com/query/v5/docs/react/guides/infinite-queries) -- `useInfiniteQuery` API with `initialPageParam`, `getNextPageParam`
- [TanStack Query v5 Paginated Queries](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries) -- `placeholderData: keepPreviousData` pattern

### Secondary (MEDIUM confidence)
- `API_REQUIREMENTS.md` -- API endpoint contracts (team ranking shape, module list params)
- `.planning/PROJECT.md` -- ACETrakx API context (Laravel pagination, BFF-style endpoints)

### Tertiary (LOW confidence)
- Team ranking API response shape -- `ApiTeamRanking` type vs `API_REQUIREMENTS.md` description differ; needs validation against actual API

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed and used in prior phases
- Architecture: HIGH -- established hook patterns in codebase; `useInfiniteQuery` is well-documented for v5
- Pitfalls: HIGH -- identified from codebase analysis and TanStack Query v5 migration docs

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable -- no moving targets; all libraries already pinned)
