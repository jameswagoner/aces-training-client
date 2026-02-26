---
phase: quick
plan: 2
subsystem: api
tags: [openapi, camelCase, transformers, auth, hooks, endpoints]

requires:
  - phase: 06-10
    provides: API integration hooks, type definitions, transformers

provides:
  - All API types aligned with OpenAPI spec (camelCase)
  - All hook endpoint paths corrected with /training/ prefix
  - Auth refresh uses Bearer header per spec
  - Logout calls POST /auth/logout server-side
  - Incident reports include required type field
  - Signed URL hooks split into video-url and pdf-url

affects: [all-pages, api-integration]

tech-stack:
  added: []
  patterns:
    - "API types use camelCase matching Laravel API resource output"
    - "Signed URLs use separate /video-url and /pdf-url endpoints"
    - "Auth refresh sends refresh token as Bearer header (not POST body)"
    - "Logout fires POST /auth/logout before clearing client tokens"

key-files:
  created: []
  modified:
    - src/types/api.ts
    - src/types/training.ts
    - src/lib/transformers.ts
    - src/lib/auth.ts
    - src/contexts/AuthContext.tsx
    - src/hooks/use-modules.ts
    - src/hooks/use-module-detail.ts
    - src/hooks/use-module-mutations.ts
    - src/hooks/use-safety.ts
    - src/hooks/use-signed-url.ts
    - src/hooks/use-submit-form.ts
    - src/hooks/use-submit-incident.ts
    - src/hooks/use-certificates.ts
    - src/hooks/use-team-ranking.ts
    - src/pages/SafetyPage.tsx
    - src/pages/DashboardPage.tsx
    - src/pages/ModuleDetailPage.tsx
    - src/components/IncidentReportForm.tsx

key-decisions:
  - "ApiModuleListItem uses status (not assignment_status) and progress (not completion_percentage) matching OpenAPI"
  - "ApiUserProfile.id is string (not number) per UserResource spec"
  - "ApiCertificate uses assignmentId (not module_id) matching CertificateResource"
  - "ApiEmergencyContact uses label/category (not name/role) matching spec"
  - "Team ranking completedModules replaces videosWatched to match spec field"
  - "useReportProgress signature changed to (step, percentage, lastPosition)"
  - "Incident type field is required with ApiIncidentType enum"

patterns-established:
  - "camelCase API types: API now returns camelCase, transformers are simpler pass-throughs"
  - "/training/ prefix: all module/certificate/safety/incident endpoints use /training/ prefix"
  - "{ data } envelope unwrapping at hook level for detail, ranking, and signed URL endpoints"

requirements-completed: []

duration: 8min
completed: 2026-02-26
---

# Quick Task 2: Fix API Endpoint Mismatches with OpenAPI Spec

**All API types, endpoint paths, request/response shapes, and auth mechanisms aligned with OpenAPI spec**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-26T21:06:43Z
- **Completed:** 2026-02-26T21:14:51Z
- **Tasks:** 3
- **Files modified:** 18

## Accomplishments

- Rewrote all 11 API type interfaces to match OpenAPI spec camelCase schemas
- Fixed 10 hooks with correct /training/ prefix, { data } envelope unwrapping, and request body shapes
- Fixed auth refresh to send refresh token as Bearer header instead of POST body
- Added logout API call (POST /auth/logout) before client-side token clearing
- Added incident type enum and required type field with UI selector

## Task Commits

Each task was committed atomically:

1. **Task 1: Update API types and transformers** - `05f97ee` (feat)
2. **Task 2: Fix API paths, envelopes, and request shapes** - `88c29c5` (feat)
3. **Task 3: Fix auth refresh and add logout API call** - `1813958` (fix)

## Files Created/Modified

- `src/types/api.ts` - All 11 API interfaces rewritten to camelCase matching OpenAPI spec
- `src/types/training.ts` - UserProfile extended with firstName/lastName/fullName/department/employeeId
- `src/lib/transformers.ts` - Simplified transformers for camelCase pass-through
- `src/lib/auth.ts` - Refresh uses Bearer header; added logoutFromServer()
- `src/contexts/AuthContext.tsx` - Logout calls server API before clearing tokens
- `src/hooks/use-modules.ts` - /training/modules path
- `src/hooks/use-module-detail.ts` - /training/modules/:id path + { data } unwrap
- `src/hooks/use-module-mutations.ts` - /training/ prefix; progress body updated to { step, percentage, lastPosition }
- `src/hooks/use-safety.ts` - /training/safety/ prefix for all 3 endpoints
- `src/hooks/use-signed-url.ts` - Split into /video-url and /pdf-url with { data } unwrap
- `src/hooks/use-submit-form.ts` - /training/modules/:id/form-submit path
- `src/hooks/use-submit-incident.ts` - /training/incidents path + type field + location
- `src/hooks/use-certificates.ts` - /training/certificates path
- `src/hooks/use-team-ranking.ts` - { data } envelope unwrap
- `src/pages/SafetyPage.tsx` - Updated property access for camelCase API types
- `src/pages/DashboardPage.tsx` - completedModules replaces videosWatched
- `src/pages/ModuleDetailPage.tsx` - Updated reportProgress call signature
- `src/components/IncidentReportForm.tsx` - Added incident type selector and type field

## Decisions Made

- ApiModuleListItem removed fields not in spec list endpoint (description, estimated_duration, category_name, quiz_questions_count) -- detail endpoint provides these
- ApiModuleStep removed embedded content fields (form_definition, quiz_questions) -- steps are lightweight position/status objects in the spec
- UserProfile type made role/company optional since the new ApiUserProfile (UserProfileResource) does not always include role
- transformModuleDetail no longer looks for quiz questions or form definitions inside steps -- these come from separate endpoints or are embedded differently
- Team ranking transformer now outputs completedModules instead of videosWatched to match spec semantics
- Incident report form gains visible type selector since the API requires type field

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added incident type UI selector to IncidentReportForm**
- **Found during:** Task 2 (fixing hooks)
- **Issue:** API now requires `type` field but the form UI had no way to select incident type
- **Fix:** Added type selector with all 7 ApiIncidentType options, state management, and validation error display
- **Files modified:** src/components/IncidentReportForm.tsx
- **Verification:** npm run build passes
- **Committed in:** 88c29c5 (Task 2 commit)

**2. [Rule 1 - Bug] Updated SafetyPage property access for camelCase types**
- **Found during:** Task 1 (updating API types)
- **Issue:** SafetyPage accessed old snake_case properties (contact.name, doc.file_url, doc.file_type, doc.file_size) that no longer exist
- **Fix:** Updated to camelCase equivalents (contact.label, doc.downloadUrl, doc.fileType, doc.fileSize)
- **Files modified:** src/pages/SafetyPage.tsx
- **Verification:** npm run build passes
- **Committed in:** 05f97ee (Task 1 commit)

**3. [Rule 1 - Bug] Updated DashboardPage team ranking field access**
- **Found during:** Task 1 (updating transformers)
- **Issue:** DashboardPage used ranking.videosWatched which no longer exists after transformer update
- **Fix:** Changed to ranking.completedModules
- **Files modified:** src/pages/DashboardPage.tsx
- **Verification:** npm run build passes
- **Committed in:** 05f97ee (Task 1 commit)

**4. [Rule 1 - Bug] Updated ModuleDetailPage reportProgress call**
- **Found during:** Task 2 (updating hooks)
- **Issue:** reportProgress(percent) call signature no longer matches hook which now requires (step, percentage, lastPosition)
- **Fix:** Changed to reportProgress('video', percent)
- **Files modified:** src/pages/ModuleDetailPage.tsx
- **Verification:** npm run build passes
- **Committed in:** 88c29c5 (Task 2 commit)

---

**Total deviations:** 4 auto-fixed (3 bugs, 1 missing critical)
**Impact on plan:** All auto-fixes necessary for build correctness after type changes. No scope creep.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Steps

- Verify against running backend that all response shapes match expectations
- Confirm signed URL TTL and adjust staleTime if needed
- Test incident type field validation with backend

---
*Quick Task: 2*
*Completed: 2026-02-26*
