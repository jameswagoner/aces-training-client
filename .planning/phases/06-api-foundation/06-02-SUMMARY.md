---
phase: 06-api-foundation
plan: 02
subsystem: api
tags: [typescript, tanstack-query, transformers, api-types, snake-case, pagination]

# Dependency graph
requires:
  - phase: 01-05 (v1.0)
    provides: UI types in src/types/training.ts (TrainingModule, UserProfile, Certificate, FormDefinition, QuizQuestion)
provides:
  - Raw API response types matching ACETrakx backend (src/types/api.ts)
  - Pure transformer functions converting API shapes to UI types (src/lib/transformers.ts)
  - Centralized query key factory for TanStack Query cache invalidation (src/lib/query-keys.ts)
affects: [07-authentication, 08-training-data, 09-safety-data, 10-forms-media, 11-polish]

# Tech tracking
tech-stack:
  added: []
  patterns: [api-type-layer, transformer-pattern, query-key-factory]

key-files:
  created:
    - src/types/api.ts
    - src/lib/transformers.ts
    - src/lib/query-keys.ts
  modified: []

key-decisions:
  - "Set correctAnswer to -1 as sentinel value for server-side graded quiz questions"
  - "FormDefinition transformer initializes submission field as null (populated after submission)"
  - "videoUrl and pdfUrl left undefined in transformModuleDetail -- populated from signed URL fetch separately"

patterns-established:
  - "API type naming: prefix with Api (e.g., ApiUserProfile, ApiModuleListItem)"
  - "Transformer naming: transformX where X matches the API type (e.g., transformModuleListItem)"
  - "Query key hierarchy: queryKeys.domain.scope(params) returning as const tuples"
  - "Integer-to-string ID conversion via String() in all transformers"
  - "Null-to-undefined coercion for optional UI fields (null from API, undefined in UI)"

requirements-completed: [AUTH-05, AUTH-06, AUTH-07]

# Metrics
duration: 2min
completed: 2026-02-25
---

# Phase 6 Plan 2: API Types, Transformers, and Query Keys Summary

**17 API response types, 8 pure transformer functions, and hierarchical query key factory bridging ACETrakx snake_case/integer-ID API to camelCase/string-ID UI types**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-26T01:51:40Z
- **Completed:** 2026-02-26T01:53:26Z
- **Tasks:** 2
- **Files created:** 3

## Accomplishments
- 17 exported interfaces in `src/types/api.ts` matching ACETrakx backend shapes (integer IDs, snake_case fields, Laravel pagination envelopes)
- 8 pure transformer functions converting API types to existing UI types with zero data loss (integer-to-string IDs, snake_case-to-camelCase, null-to-undefined)
- Centralized query key factory with hierarchical prefix matching for modules, user, certificates, and safety domains

## Task Commits

Each task was committed atomically:

1. **Task 1: Create API response type definitions** - `b6cfb7e` (feat)
2. **Task 2: Create transformer functions and query key hierarchy** - `b5997de` (feat)

## Files Created/Modified
- `src/types/api.ts` - 17 raw API response type interfaces (ApiPaginatedResponse, ApiAuthResponse, ApiUserProfile, ApiModuleListItem, ApiModuleDetail, ApiModuleStep, ApiQuizQuestion, ApiQuizSubmissionResponse, ApiFormDefinition, ApiFormField, ApiCertificate, ApiTeamRanking, ApiSafetyReference, ApiSafetyDocument, ApiEmergencyContact, ApiIncidentReport, ApiSignedUrlResponse)
- `src/lib/transformers.ts` - 8 pure transformer functions (transformModuleListItem, transformModuleDetail, transformQuizQuestion, transformFormDefinition, transformFormField, transformUserProfile, transformCertificate, transformPaginatedModules)
- `src/lib/query-keys.ts` - Centralized queryKeys factory with as const tuples for type-safe TanStack Query cache management

## Decisions Made
- Set `correctAnswer: -1` as sentinel value for quiz questions since server handles grading -- client never knows correct answers
- FormDefinition transformer initializes `submission` field as `null` since it is populated after form submission, not from API response
- `videoUrl` and `pdfUrl` left `undefined` in `transformModuleDetail` -- these are populated separately from signed URL fetch endpoints, not embedded in the module detail response

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- API type layer is complete and ready for hook/service integration in subsequent plans
- Transformer functions are pure TypeScript with no React dependency, independently testable
- Query key hierarchy ready for use in TanStack Query hooks across all domains (modules, user, certificates, safety)
- All three files compile cleanly with zero TypeScript errors

## Self-Check: PASSED

- FOUND: src/types/api.ts
- FOUND: src/lib/transformers.ts
- FOUND: src/lib/query-keys.ts
- FOUND: b6cfb7e (Task 1 commit)
- FOUND: b5997de (Task 2 commit)

---
*Phase: 06-api-foundation*
*Completed: 2026-02-25*
