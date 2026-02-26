---
phase: 10-forms-uploads-and-safety
plan: 03
subsystem: ui
tags: [react, multipart, formdata, file-upload, validation, api-hooks, safety, profile]

# Dependency graph
requires:
  - phase: 10-forms-uploads-and-safety
    provides: useSubmitForm, useSubmitIncident mutation hooks; useSafetyReferences/Documents/Contacts query hooks; usePaginatedCertificates; parseValidationErrors; ErrorState; skeletons
provides:
  - ModuleForm with File object photo state and multipart submission via useSubmitForm
  - IncidentReportForm with API-matching fields and multipart submission via useSubmitIncident
  - SafetyPage with API-backed references, documents, and emergency contacts
  - ProfilePage with API-backed profile data and paginated certificates
affects: [10-04]

# Tech tracking
tech-stack:
  added: []
  patterns: [File object photo state with URL.createObjectURL preview, category-to-icon mapping for API data without icons]

key-files:
  created: []
  modified:
    - src/components/ModuleForm.tsx
    - src/components/IncidentReportForm.tsx
    - src/pages/SafetyPage.tsx
    - src/pages/ProfilePage.tsx
    - src/pages/ModuleDetailPage.tsx

key-decisions:
  - "File objects stored directly (not base64) with URL.createObjectURL for preview -- avoids expensive base64 encoding"
  - "SafetyPage category-to-icon mapping function since API references lack icon data"
  - "Emergency contact buttons use tel: links for native mobile phone dialing"
  - "ProfilePage uses auth context fallback (profile?.name ?? user?.name) same pattern as DashboardPage"
  - "IncidentReportForm witnesses field removed -- not in API contract"

patterns-established:
  - "File upload: store File[] in state, URL.createObjectURL for preview, flat array for FormData submission"
  - "422 error display: parseValidationErrors in catch block, fieldErrors state, per-field error <p> elements"
  - "API data icon mapping: getCategoryIcon function maps category strings to lucide-react icons"

requirements-completed: [FORM-04, FORM-05, SAFE-04]

# Metrics
duration: 3min
completed: 2026-02-26
---

# Phase 10 Plan 03: Form/Page API Wiring Summary

**ModuleForm and IncidentReportForm refactored for File object multipart submission with 422 validation errors; SafetyPage and ProfilePage wired to API hooks with loading/error states**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-26T03:27:00Z
- **Completed:** 2026-02-26T03:30:52Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- ModuleForm stores photos as File objects and submits via useSubmitForm multipart mutation with 422 per-field error display
- IncidentReportForm uses controlled state, title field, critical severity level, date/time combined to ISO occurred_at, submits via useSubmitIncident
- SafetyPage fetches references/documents/contacts from API with category-to-icon mapping and document download links
- ProfilePage displays useProfile data with auth context fallback and paginated certificates with Load More button

## Task Commits

Each task was committed atomically:

1. **Task 1: Refactor ModuleForm and IncidentReportForm for File objects and multipart submission** - `834dc1a` (feat)
2. **Task 2: Wire SafetyPage and ProfilePage to API hooks** - `461a4e6` (feat)

## Files Created/Modified
- `src/components/ModuleForm.tsx` - File object photo state, useSubmitForm multipart submission, 422 field error display
- `src/components/IncidentReportForm.tsx` - Controlled state, title field, critical severity, useSubmitIncident multipart submission, 422 field errors
- `src/pages/SafetyPage.tsx` - API-backed references with category-to-icon mapping, documents with download links, emergency contacts with phone buttons
- `src/pages/ProfilePage.tsx` - useProfile with auth fallback, usePaginatedCertificates with Load More, loading skeleton, error state
- `src/pages/ModuleDetailPage.tsx` - Added moduleId prop to ModuleForm component usage

## Decisions Made
- File objects stored directly in state (not base64) with URL.createObjectURL for inline preview -- avoids expensive FileReader encoding
- SafetyPage uses getCategoryIcon function mapping category strings (Emergency, Medical, Fire, PPE) to lucide-react icons since API data lacks icon fields
- Emergency contact buttons use `tel:` protocol links for native mobile phone dialing rather than toast notifications
- ProfilePage follows same auth context fallback pattern as DashboardPage (profile?.name ?? user?.name)
- IncidentReportForm witnesses field removed since it does not map to the ApiIncidentReport contract; location field made optional

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All four target files refactored with zero mock data imports
- Zero FileReader.readAsDataURL calls remain
- Zero setTimeout mock submissions remain
- Ready for Plan 04 (remaining page wiring and integration testing)

## Self-Check: PASSED

- All 5 modified files verified on disk
- Commit 834dc1a found (Task 1)
- Commit 461a4e6 found (Task 2)
- TypeScript compilation: zero errors
- Zero mockData imports in target files

---
*Phase: 10-forms-uploads-and-safety*
*Completed: 2026-02-26*
