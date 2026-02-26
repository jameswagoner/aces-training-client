# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-25)

**Core value:** Workers can access and complete assigned safety training through a mobile-first interface connected to ACETrakx backend
**Current focus:** Phase 8 - Module Content

## Current Position

Phase: 8 of 11 (Module Content)
Plan: 1 of 2 in current phase (1 complete)
Status: In Progress
Last activity: 2026-02-26 -- Completed 08-01-PLAN.md (Module Content Hooks)

Progress: [==============........] 68% (7.5/11 phases)

## Performance Metrics

**Velocity:**
- Total plans completed: 7 (v1.0)
- Average duration: --
- Total execution time: --

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1-5 (v1.0) | 7 | -- | -- |
| 6 (API Foundation) | 1 | 2min | 2min |
| 7 (Auth Flow) | 2 | 4min | 2min |
| 8 (Module Content) | 1 | 1min | 1min |

**Recent Trend:**
- v1.0 completed in single session
- Trend: Stable

*Updated after each plan completion*
| Phase 08 P01 | 1min | 2 tasks | 3 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Replace mock data completely (no fallback mode) -- API is the source of truth
- Skip department/admin views for v2.0 -- crew member experience only
- Access token in memory (module-scoped variable), refresh token in localStorage for XSS protection (06-01)
- refreshAccessToken uses bare axios.post() to avoid interceptor loop (06-01)
- QueryClient retry disabled for 401/403 -- Axios interceptor handles auth (06-01)
- refetchOnWindowFocus disabled for mobile construction workers on job sites (06-01)
- Set correctAnswer to -1 as sentinel value for server-side graded quiz questions (06-02)
- videoUrl/pdfUrl left undefined in transformModuleDetail -- populated from signed URL fetch separately (06-02)
- AuthProvider placed inside QueryClientProvider, outside BrowserRouter (07-01)
- Logout order: clearTokens -> queryClient.clear -> setUser(null) to prevent race conditions (07-01)
- Auth failure callback pattern decouples Axios interceptor from React component tree (07-01)
- InputOTP onComplete auto-submits verification without separate button press (07-02)
- Resend cooldown set to 60 seconds matching typical SMS OTP rate limits (07-02)
- Smartphone icon for OTP step (not CheckCircle2) since verification is not yet complete (07-02)
- useReportProgress is plain useCallback (not useMutation) for fire-and-forget progress reporting (08-01)
- Signed URL staleTime 2min / gcTime 5min -- conservative relative to assumed 5-15min TTL (08-01)
- useCompleteModule invalidates modules+certificates+profile caches via Promise.all (08-01)

### Pending Todos

None.

### Blockers/Concerns

- Signed URL TTL from ACETrakx API is unconfirmed (assumed 5-15 min) -- affects Phase 8 staleTime config
- Exact multipart field names (photos[] vs images[] vs files[]) need verification against OpenAPI spec -- affects Phase 10
- OTP rate limiting behavior is unconfirmed -- 60s resend cooldown implemented in 07-02 as mitigation

## Session Continuity

Last session: 2026-02-26
Stopped at: Completed 08-01-PLAN.md (Module Content Hooks)
Resume file: None
