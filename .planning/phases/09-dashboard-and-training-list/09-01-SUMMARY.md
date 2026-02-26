---
phase: 09-dashboard-and-training-list
plan: 01
subsystem: api
tags: [react-query, tanstack-query, hooks, infinite-query, transformers]

# Dependency graph
requires:
  - phase: 06-api-foundation
    provides: apiClient, query-keys, transformers, API types
provides:
  - useProfile hook for user profile data
  - useTeamRanking hook for dashboard ranking display
  - useModules hook with infinite query and status filtering
  - useDashboardModules hook for first-page dashboard view
  - useCertificates hook for certificate list
  - ApiTeamRankingSummary type and transformTeamRanking transformer
affects: [09-02-dashboard-and-training-list, 10-safety-and-profile]

# Tech tracking
tech-stack:
  added: []
  patterns: [useInfiniteQuery with getNextPageParam for paginated lists, separate dashboard vs full-list hooks for same endpoint]

key-files:
  created:
    - src/hooks/use-profile.ts
    - src/hooks/use-team-ranking.ts
    - src/hooks/use-modules.ts
    - src/hooks/use-certificates.ts
  modified:
    - src/types/api.ts
    - src/lib/transformers.ts

key-decisions:
  - "Separate useDashboardModules (useQuery, first page) from useModules (useInfiniteQuery, filtered) for different cache and loading semantics"
  - "ApiTeamRankingSummary kept distinct from existing ApiTeamRanking since they represent different API responses"

patterns-established:
  - "useInfiniteQuery pattern: initialPageParam=1, getNextPageParam checks current_page >= last_page"
  - "Dashboard vs list hooks: same endpoint, different query types and keys for cache separation"

requirements-completed: [DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06]

# Metrics
duration: 2min
completed: 2026-02-26
---

# Phase 9 Plan 1: Dashboard and Training Query Hooks Summary

**TanStack Query hooks for profile, team ranking, paginated modules (infinite query with status filter), and certificates data layer**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-26T02:55:54Z
- **Completed:** 2026-02-26T02:57:35Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Added ApiTeamRankingSummary type and transformTeamRanking transformer for dashboard ranking display
- Created four query hooks (useProfile, useTeamRanking, useCertificates, useModules) following established patterns from use-module-detail.ts
- Implemented useInfiniteQuery with status filter param in query key for cache separation across different filter views
- Provided separate useDashboardModules hook using simple useQuery for first-page-only dashboard needs

## Task Commits

Each task was committed atomically:

1. **Task 1: Add team ranking API type and transformer** - `d2409e6` (feat)
2. **Task 2: Create useProfile, useTeamRanking, useCertificates, and useModules hooks** - `8eb42ed` (feat)

## Files Created/Modified
- `src/types/api.ts` - Added ApiTeamRankingSummary interface for GET /user/team-ranking response
- `src/lib/transformers.ts` - Added transformTeamRanking function and TeamRanking type export
- `src/hooks/use-profile.ts` - useProfile hook wrapping GET /users/me with transformUserProfile
- `src/hooks/use-team-ranking.ts` - useTeamRanking hook wrapping GET /user/team-ranking with transformTeamRanking
- `src/hooks/use-certificates.ts` - useCertificates hook wrapping GET /certificates with transformCertificate
- `src/hooks/use-modules.ts` - useModules (infinite query with status filter) and useDashboardModules (first page only)

## Decisions Made
- Separated useDashboardModules (useQuery, first page) from useModules (useInfiniteQuery, filtered) -- different cache and loading semantics for different page needs
- ApiTeamRankingSummary kept distinct from existing ApiTeamRanking since they represent fundamentally different API responses (summary vs individual records)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All query hooks ready for Plan 02 to consume in DashboardPage and TrainingPage UI refactoring
- Hook pattern consistent across all data endpoints -- profile, ranking, modules, certificates
- useModules provides infinite scrolling capability for TrainingPage; useDashboardModules provides simple first-page view for DashboardPage

## Self-Check: PASSED

All 7 files verified present. Both commit hashes (d2409e6, 8eb42ed) confirmed in git log.

---
*Phase: 09-dashboard-and-training-list*
*Completed: 2026-02-26*
