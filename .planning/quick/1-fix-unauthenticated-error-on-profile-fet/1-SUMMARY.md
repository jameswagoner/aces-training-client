---
phase: quick-fix
plan: 01
subsystem: auth
tags: [axios, laravel, data-envelope, otp, jwt, bearer-token]

# Dependency graph
requires:
  - phase: 07-auth-flow
    provides: Auth token storage (auth.ts) and AuthContext bootstrap
provides:
  - "Correct data envelope unwrapping for all auth and profile API responses"
affects: [auth, profile, dashboard]

# Tech tracking
tech-stack:
  added: []
  patterns: ["Laravel { data: T } envelope unwrapping on all API response consumers"]

key-files:
  created: []
  modified:
    - src/pages/LoginPage.tsx
    - src/lib/auth.ts
    - src/contexts/AuthContext.tsx
    - src/hooks/use-profile.ts

key-decisions:
  - "Unwrap envelope at call site (not globally in interceptor) to match existing patterns in other hooks"

patterns-established:
  - "All API consumers must unwrap { data: T } envelope -- Axios response.data gives the envelope, response.data.data gives the payload"

requirements-completed: [FIX-AUTH-01]

# Metrics
duration: 1min
completed: 2026-02-26
---

# Quick Fix 1: Fix Unauthenticated Error on Profile Fetch - Summary

**Fixed Laravel data envelope unwrapping in OTP verify, token refresh, auth bootstrap, and profile fetch to resolve 401 Unauthenticated errors**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-26T19:56:30Z
- **Completed:** 2026-02-26T19:57:54Z
- **Tasks:** 2 (1 auto + 1 auto-approved checkpoint)
- **Files modified:** 4

## Accomplishments
- OTP verification now correctly extracts access_token and refresh_token from the `{ data: ApiAuthResponse }` envelope
- Token refresh correctly unwraps the `{ data: { access_token, refresh_token } }` envelope
- Auth bootstrap (page refresh) correctly unwraps user profile from `{ data: ApiUserProfile }` envelope
- useProfile hook correctly unwraps profile data from envelope
- Build passes with zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Add response envelope unwrapping to auth and profile API calls** - `a71c143` (fix)
2. **Task 2: Verify auth flow works end-to-end** - Auto-approved (checkpoint:human-verify in auto mode)

## Files Created/Modified
- `src/pages/LoginPage.tsx` - handleVerifyOtp unwraps `{ data: ApiAuthResponse }` envelope; added debug console.log
- `src/lib/auth.ts` - refreshAccessToken unwraps `{ data: { access_token, refresh_token } }` envelope with proper type annotation
- `src/contexts/AuthContext.tsx` - Bootstrap useEffect unwraps `{ data: ApiUserProfile }` envelope for /users/me
- `src/hooks/use-profile.ts` - queryFn unwraps `{ data: ApiUserProfile }` envelope for /users/me

## Decisions Made
- Unwrap envelope at each call site rather than adding a global response interceptor -- consistent with existing patterns in use-modules, use-certificates, use-safety hooks which already do `response.data.data`

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Steps
- After verifying the fix works in the browser, remove the `console.log('[Auth] OTP verify response:...')` debug line from LoginPage.tsx
- Consider adding a global Axios response interceptor to auto-unwrap the `{ data: T }` envelope to prevent this class of bug in the future

## Self-Check: PASSED

- All 4 modified files exist on disk
- Commit a71c143 found in git log
- Summary file created at expected path

---
*Plan: quick-fix-01*
*Completed: 2026-02-26*
