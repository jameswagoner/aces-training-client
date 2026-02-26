---
phase: 10-forms-uploads-and-safety
plan: 01
subsystem: api
tags: [react-query, multipart, formdata, infinite-query, safety, certificates]

# Dependency graph
requires:
  - phase: 06-api-foundation
    provides: apiClient, queryKeys, api types
  - phase: 08-module-content
    provides: mutation hook patterns (use-module-mutations.ts)
  - phase: 09-dashboard-training
    provides: useInfiniteQuery pattern (use-modules.ts)
provides:
  - useSafetyReferences, useSafetyDocuments, useEmergencyContacts query hooks
  - useSubmitForm multipart mutation hook
  - useSubmitIncident multipart mutation hook
  - usePaginatedCertificates infinite query hook
affects: [10-02, 10-03, 10-04]

# Tech tracking
tech-stack:
  added: []
  patterns: [multipart FormData mutation with photos[], safety query hooks]

key-files:
  created:
    - src/hooks/use-safety.ts
    - src/hooks/use-submit-form.ts
    - src/hooks/use-submit-incident.ts
  modified:
    - src/hooks/use-certificates.ts

key-decisions:
  - "Safety API responses wrapped in { data: T[] } envelope, unwrapped in queryFn"
  - "FormData text fields appended before file fields for consistent multipart ordering"
  - "Axios auto-detects FormData Content-Type -- no manual header override"

patterns-established:
  - "Multipart mutation: build FormData with text fields first, then photos[] key for files"
  - "Safety hooks use direct API types without transformation (simple flat structures)"

requirements-completed: [FORM-01, FORM-02, FORM-03, SAFE-01, SAFE-02, SAFE-03, SAFE-05]

# Metrics
duration: 3min
completed: 2026-02-26
---

# Phase 10 Plan 01: Safety/Form/Incident Hooks Summary

**React Query hooks for safety data fetching, multipart form/incident submission, and paginated certificates with infinite query**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-26T03:20:59Z
- **Completed:** 2026-02-26T03:24:42Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Three safety query hooks (references, documents, emergency contacts) for SafetyPage consumption
- Two multipart mutation hooks (form submission with photos, incident reports with photos/geolocation)
- Paginated certificates hook using useInfiniteQuery alongside existing simple useCertificates

## Task Commits

Each task was committed atomically:

1. **Task 1: Create safety query hooks and form/incident mutation hooks** - `0e03203` (feat)
2. **Task 2: Add paginated certificates hook to use-certificates.ts** - `c575ef7` (feat)

## Files Created/Modified
- `src/hooks/use-safety.ts` - Safety references, documents, and emergency contacts query hooks
- `src/hooks/use-submit-form.ts` - Multipart form submission mutation with JSON responses + photos
- `src/hooks/use-submit-incident.ts` - Multipart incident report mutation with text fields + geolocation + photos
- `src/hooks/use-certificates.ts` - Added usePaginatedCertificates infinite query alongside existing useCertificates

## Decisions Made
- Safety API responses assumed to return `{ data: T[] }` envelope (consistent with other list endpoints) -- unwrapped in queryFn
- FormData text fields appended before file fields for consistent multipart ordering across both mutation hooks
- Axios auto-detects FormData and sets Content-Type with boundary automatically -- no manual header override needed
- Safety types (ApiSafetyReference, ApiSafetyDocument, ApiEmergencyContact) used directly without transformation -- simple flat structures that map cleanly to UI

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All data hooks ready for SafetyPage integration (Plan 02)
- Form/incident mutation hooks ready for ModuleForm and IncidentReportForm wiring (Plans 03-04)
- Paginated certificates hook ready for ProfilePage integration

## Self-Check: PASSED

- All 4 hook files exist (3 created, 1 modified)
- SUMMARY.md created
- Commit 0e03203 found (Task 1)
- Commit c575ef7 found (Task 2)
- TypeScript compilation: zero errors

---
*Phase: 10-forms-uploads-and-safety*
*Completed: 2026-02-26*
