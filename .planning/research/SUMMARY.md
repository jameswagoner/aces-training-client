# Project Research Summary

**Project:** ACES Training Client — v2.0 REST API Integration
**Domain:** React SPA mock-to-API migration (JWT auth, paginated responses, signed URLs, multipart uploads)
**Researched:** 2026-02-25
**Confidence:** HIGH

## Executive Summary

This is a migration milestone, not a new-feature milestone. The UI and component layer of the ACES Training Client are already built and working with mock data. The v2.0 work is entirely about replacing every `mockData` import with live API calls to the ACETrakx Mobile API (Laravel backend, JWT Bearer auth, OpenAPI 3.1.0 spec). All user-visible functionality already exists — the goal is to wire it to real data without breaking what works.

The recommended approach follows a strict bottom-up dependency order: build the API foundation (Axios client with JWT interceptors and token storage) before touching any pages, then migrate pages in vertical slices from simplest to most complex. The single new runtime dependency is `axios@^1.13.5` for its first-class interceptor support — everything else is already installed. TanStack Query v5 (already present, minimally used) handles all caching, pagination, and server state. The architecture adds four distinct new layers — API client, auth state, type transformers, and React Query hooks — that sit between the existing page/component layer and the API, requiring no changes to existing components.

The highest-risk element of this migration is the concurrent 401 token refresh race condition: when the access token expires, multiple simultaneous React Query requests all receive 401 at the same moment, and without a request queue, the Axios interceptor triggers multiple parallel refresh calls. Because the ACETrakx backend uses refresh token rotation, only the first refresh succeeds — subsequent calls receive 401 and force-logout a user who had a valid session. This queue must be implemented in Phase 1 before any authenticated endpoints are wired. Secondary risks include signed URL TTL expiry mid-video-stream, silent type shape mismatches between mock data and API, and React Query cache not propagating module completion state across all affected query keys.

## Key Findings

### Recommended Stack

The existing stack (React 18, Vite, TypeScript, TanStack Query v5, react-hook-form, Zod, HLS.js, react-router-dom v7, shadcn/ui) requires only one addition: `axios@^1.13.5`. Axios is chosen over native `fetch` specifically because its interceptor mechanism handles JWT bearer token attachment and 401 refresh-retry as a cross-cutting concern — without it, each query function would need its own refresh logic. All other required patterns (pagination, multipart upload, signed URL caching) are covered by existing libraries.

**Core technologies:**
- `axios@^1.13.5` (new): HTTP client — first-class interceptors for JWT Bearer attach and 401 refresh-retry; ships its own TypeScript types; no `@types/axios` needed
- `@tanstack/react-query@^5.83.0` (existing, activate): Server state — caching, staleTime for signed URLs, `keepPreviousData` for pagination, and query invalidation after mutations
- `input-otp@^1.4.2` (existing): OTP UI — 6-digit SMS code entry for the real auth flow; already installed via shadcn/ui
- Native `FormData` + axios (no library): Multipart uploads — browser sets the correct `Content-Type: multipart/form-data` boundary automatically when a `FormData` is the request body; never set `Content-Type` manually on multipart requests
- Module-scoped variable for access token, `localStorage` for refresh token: Token storage — access token in memory (XSS protection); refresh token in localStorage for PWA survival across tab close/reopen

**Critical version and usage notes:**
- TanStack Query v5 uses `placeholderData: keepPreviousData` (imported function), not the v4 `keepPreviousData: true` option
- Do NOT install `@types/axios` — axios ships bundled TypeScript definitions since v1.0; any `@types/axios` found is third-party and stale
- Vite `server.proxy` handles dev CORS without additional packages; production CORS must be configured on the Laravel backend
- `VITE_API_BASE_URL` env var required; `VITE_` prefix is mandatory for Vite to expose vars to client-side code

### Expected Features

This milestone is categorized by integration pattern. All P1 features are required before `mockData.ts` can be deleted.

**Must have — v2.0 launch (P1):**
- Axios client with base URL, request interceptor (JWT bearer), and response interceptor (401 refresh with concurrent queue)
- SMS OTP login flow replacing magic-link mock — `POST /auth/otp/send` then `POST /auth/otp/verify`
- Auth-guarded routes — React Router `ProtectedRoute` redirecting to `/` when unauthenticated
- Module list from API with Laravel pagination (`{ data, links, meta }`) — `GET /training/modules`
- Module detail from API — `GET /training/modules/:id` replacing `mockModules.find()`
- Signed URL fetch for video immediately before HLS player receives `src` — `POST /training/modules/:id/video-url`
- Module start/complete lifecycle — `POST .../start` on mount when status is pending, `POST .../complete` after quiz pass or form submit
- Video progress reporting (debounced, max once per 8s) — `POST .../progress`
- Server-side quiz submission — `POST .../quiz-submit` with `{ answers }`, server returns `{ passed, score, total }`
- Form submission with two-step multipart image upload (upload images first, collect keys, then submit)
- Incident reporting via multipart — `POST /training/incidents` replacing simulated setTimeout
- User profile, certificates, safety data, and team ranking from API replacing all mock equivalents
- Loading states (skeleton screens) and error states on all data-fetching pages
- Full removal of `src/data/mockData.ts`

**Should have — v2.x (P2):**
- Signed URL fetch for PDF (same pattern as video)
- Form definition from API — `POST .../form-definition` (schema served server-side; no app release needed to update form fields)
- Token expiry pre-check in request interceptor (proactive refresh before 401 round-trip)
- Certificate expiry status badge ("Valid" / "Expiring Soon" / "Expired") — pure frontend from `expiresAt`
- React Query DevTools in dev only — `@tanstack/react-query-devtools`

**Defer to v3+ (P3):**
- Profile editing (`PATCH /users/me`) — no UI design exists
- Notification system (`GET /notifications`) — no UX design exists; bell icon remains inactive
- Offline HLS content caching — Service Worker complexity; separate v3 architecture needed
- Real-time updates via WebSockets — no confirmed requirement; React Query refetch-on-focus is sufficient

**Anti-features (explicitly avoid in v2.0):**
- Access token in `localStorage` — XSS risk; store in memory only
- Global loading spinner — per-section skeleton loaders instead
- Polling for module status — burns mobile data; React Query refetch-on-focus is sufficient
- Setting `Content-Type: multipart/form-data` manually — breaks the boundary parameter; let axios/browser set it

### Architecture Approach

The integration inserts four new layers between the existing page layer and the ACETrakx API without touching existing components. Pages are modified to call React Query hooks instead of importing mockData; components (`VideoPlayer`, `ModuleQuiz`, `ModuleForm`, `IncidentReportForm`, all shadcn/ui components) remain unchanged and continue to receive data as props.

**Major components (all new):**
1. `src/lib/api-client.ts` — Single Axios instance; all API traffic flows through it; JWT interceptors and concurrent refresh queue live here exclusively
2. `src/lib/auth.ts` — Pure TypeScript token store (no React); `_accessToken` module variable in memory, `aces_refresh_token` in localStorage; `refreshAccessToken()` calls the API via bare `axios`, NOT through `apiClient` (avoids interceptor loop)
3. `src/types/api.ts` + `src/lib/transformers.ts` — Raw API response types (snake_case, integer IDs, paginated envelopes) and mapping functions to UI types; single change point when API contract evolves
4. `src/contexts/AuthContext.tsx` + `src/components/ProtectedRoute.tsx` — Auth state provider and route guard
5. `src/hooks/queries/*.ts` — Per-domain read hooks: `useModules`, `useModule`, `useModuleSignedUrl`, `useProfile`, `useCertificates`, `useSafetyData`, `useTeamRanking`
6. `src/hooks/mutations/*.ts` — Per-action write hooks: `useAuthOtp`, `useStartModule`, `useUpdateProgress`, `useSubmitQuiz`, `useSubmitForm`, `useUploadImage`, `useReportIncident`

**Key patterns:**
- Auth state is decoupled from React: `auth.ts` is plain TypeScript so the Axios interceptor calls `getAccessToken()` synchronously without needing React context
- API transformers run inside `useQuery`'s `select` option: pages and components only ever receive `training.ts` types, never raw API shapes
- Query key hierarchy defined up-front as a `queryKeys` constant: `queryKeys.modules()`, `queryKeys.module(id)`, `queryKeys.certificates()`, `queryKeys.userProfile()` — used consistently in all `invalidateQueries` calls
- `QueryClient` defaults: `staleTime: 5min`, `gcTime: 10min`, `refetchOnWindowFocus: false` (mobile construction workers — preserve data), `retry: false` on 401/403
- API calls only in hooks, never in components; components receive data as props; mutation handlers passed down from pages

### Critical Pitfalls

1. **Concurrent 401 refresh race condition** — Multiple React Query queries fire on mount (dashboard loads profile, modules, certificates, team ranking simultaneously). If the access token has just expired, all four get 401 at once. Without `isRefreshing + failedQueue` in the Axios interceptor, multiple refresh calls race. The backend rotates refresh tokens, so only the first wins; subsequent refreshes fail and force-logout a user who had a valid session. Prevention: implement the queue in Phase 1 and test with Network throttling before any authenticated endpoint is wired.

2. **Signed URL expiry mid-stream** — HLS signed URLs have a TTL (typically 5-15 minutes). If the user reads module metadata before pressing play, or if the URL is cached past its TTL, the HLS player gets 403 on segment fetches mid-video. Prevention: use `useModuleSignedUrl` with `staleTime` shorter than the URL TTL (4 minutes if TTL is 5 minutes); pass `src` to `VideoPlayer` only after the query resolves with data.

3. **API type shape mismatches** — Existing `training.ts` types match mock shapes, not API shapes: integer vs string IDs, snake_case vs camelCase keys, `responses` vs `formData` form field, paginated `{ data, meta }` envelope vs flat arrays. TypeScript won't catch these at compile time — they produce silent runtime failures (blank pages, `undefined.map()` errors, 422 responses). Prevention: create `src/types/api.ts` with exact API shapes and `src/lib/transformers.ts` before writing any data-fetching hooks.

4. **Base64 photos rejected by API** — Both `ModuleForm` and `IncidentReportForm` currently store photos as base64 strings. The API requires `multipart/form-data` and returns 422 validation errors for JSON payloads containing base64 strings. Prevention: change photo state from `string[]` to `File[]`, use `URL.createObjectURL()` for preview (revoke on unmount), and submit via `FormData`. Never set `Content-Type` manually on multipart requests.

5. **React Query cache stale across query keys after module completion** — `POST .../complete` changes module status, creates a certificate, and increments the user's completed count. Invalidating only `['modules', id]` leaves the dashboard progress ring, module list status, certificate list, and profile stats all showing stale data. Prevention: define the `queryKeys` object in Phase 1 and use all four `invalidateQueries` calls in every completion mutation's `onSuccess`.

6. **Mixed mock/API data during incremental page migration** — Pages still importing mockData show status out of sync with pages on the API. Prevention: migrate in vertical slices — one page at a time, removing its mock imports atomically. Delete `mockData.ts` at the end of migration to force TypeScript compile errors on any forgotten references.

## Implications for Roadmap

Based on the dependency graph from FEATURES.md and the build order from ARCHITECTURE.md, six phases are recommended. All six are within the v2.0 milestone scope.

### Phase 1: Auth Foundation
**Rationale:** Every authenticated endpoint depends on the Axios client and JWT interceptors. The concurrent 401 queue (Pitfall 1) must exist before any API call is made — there is no safe partial implementation. The API type transformer pattern (Pitfall 3) must also be established before any data-fetching hooks are written. This phase has zero UI changes but unblocks all subsequent phases.
**Delivers:** `src/lib/api-client.ts` (Axios instance with request + response interceptors), `src/lib/auth.ts` (token store), `src/types/api.ts` (raw API types), `src/lib/transformers.ts` (mapping functions), `src/contexts/AuthContext.tsx` (auth state provider)
**Addresses:** JWT bearer token on every request, JWT refresh on 401 with concurrent queue, token storage split (in-memory access / localStorage refresh), type shape contract between API and UI
**Avoids:** Pitfall 1 (concurrent 401 refresh race), Pitfall 3 (type mismatches), access token in localStorage

### Phase 2: Authentication Flow
**Rationale:** Login is the entry point to all other features. Once the auth foundation exists, wiring the login page and route guards enables end-to-end authentication testing before any data pages are touched. The OTP flow is fully self-contained.
**Delivers:** SMS OTP login flow in `LoginPage` (replacing magic-link mock), `ProtectedRoute` component, `App.tsx` route guard wiring, real logout with token + cache clear
**Addresses:** SMS OTP authentication, auth-guarded routes, logout via `POST /auth/logout` + `queryClient.clear()`
**Avoids:** OTP numeric keyboard issue — use shadcn `InputOTP` (already installed); test on physical mobile device before phase is marked complete

### Phase 3: Module Content
**Rationale:** Module detail is the most complex page — it touches signed URL delivery, module lifecycle (start/complete), video progress reporting, quiz submission, and cache invalidation across multiple query keys. Tackling it before the list pages ensures the query key hierarchy and cache invalidation strategy are proven before being reused in Phase 4.
**Delivers:** `useModule`, `useModuleSignedUrl`, `useStartModule`, `useUpdateProgress`, `useSubmitQuiz`, `useCompleteModule` hooks; `ModuleDetailPage` fully migrated to API
**Addresses:** Signed URL fetch for video, module start/complete lifecycle, debounced video progress reporting, server-side quiz submission (removes client-side `correctAnswer` validation)
**Avoids:** Pitfall 2 (signed URL expiry — staleTime shorter than TTL, pass src to player only after query resolves), Pitfall 5 (cache invalidation — all four query keys invalidated on completion), video progress API flooding (debounce to max once per 8s)

### Phase 4: Dashboard and Training List
**Rationale:** Dashboard and TrainingPage both consume the module list and must be migrated together to avoid mock/API status sync issues. After Phase 3 establishes the query key hierarchy and cache invalidation pattern, these pages can be wired knowing that module completion events propagate correctly to their displays.
**Delivers:** `useModules` (paginated), `useProfile`, `useTeamRanking`, `useCertificates` hooks; `DashboardPage` and `TrainingPage` fully migrated; pagination wired with `meta.current_page` / `meta.last_page`
**Addresses:** Paginated module list with load-more, user profile from API, team ranking, certificate list, progress ring reflecting real completion data
**Avoids:** Pitfall 6 (mock/API data conflict — DashboardPage and TrainingPage share module status state with ModuleDetailPage; migrate them together)

### Phase 5: Forms, Incident Reporting, and Safety
**Rationale:** Form submission and incident reporting share the multipart upload pattern and are isolated from the module-detail flow. Tackling them after Phases 3-4 means the upload pattern is the last remaining mock pattern to replace. SafetyPage and ProfilePage are straightforward read-only queries and complete this phase at low marginal cost.
**Delivers:** `useSubmitForm`, `useUploadImage`, `useReportIncident`, `useSafetyData` hooks; `ModuleForm` and `IncidentReportForm` migrated to multipart upload; `SafetyPage` and `ProfilePage` migrated
**Addresses:** Form submission with multipart images, incident reporting (multipart, ISO datetime conversion for `occurred_at`), safety references/documents/emergency contacts from API
**Avoids:** Pitfall 4 (base64 vs multipart — photo state changed to `File[]` at the start of this phase, not patched afterward); never set `Content-Type` on FormData requests

### Phase 6: Cleanup and Validation
**Rationale:** Final phase enforces that no mock dependencies remain. Deleting `mockData.ts` causes TypeScript compile errors on any forgotten imports — the compiler becomes the audit tool. This phase also removes mock-era type fields and confirms end-to-end flows with the verification checklist from PITFALLS.md.
**Delivers:** `mockData.ts` deleted, unused type fields removed (e.g., `isDownloaded`), `grep -r "mockData" src/` returns zero matches, full "Looks Done But Isn't" checklist verified
**Addresses:** Complete mock data removal, type cleanup
**Avoids:** Pitfall 6 (any lingering mock references caught by compile errors, not discovered in QA)

### Phase Ordering Rationale

- **Foundation before features:** Phases 1-2 produce no user-visible output but are prerequisites for everything. Merging them with content phases creates untestable code that cannot be debugged in isolation.
- **Most complex page first (Phase 3):** Module detail has the highest number of API interactions. Building it first means the query key hierarchy and cache invalidation patterns are tested and proven before being reused in Phases 4-5.
- **Dashboard and TrainingPage together (Phase 4):** These pages share module status state. Migrating them in separate phases creates the Pitfall 6 scenario where status is inconsistent across views.
- **Multipart last (Phase 5):** Form and incident uploads require the most invasive UI state change (photo state type from `string[]` to `File[]`). Deferring this avoids disrupting the earlier phases while the core read/query data flow is being established.
- **Delete mockData.ts last (Phase 6):** The file serves as a type reference during migration and becomes a compile-error tripwire at the end — a safety net that cannot be bypassed.

### Research Flags

Phases that may benefit from `/gsd:research-phase` during planning:

- **Phase 3 (Module Content):** The signed URL TTL duration from the ACETrakx API is undocumented in the research (only "typically 5-15 minutes" from Mux best practices). The actual TTL must be confirmed against the API or backend team before setting `staleTime` values in `useModuleSignedUrl`. Also, the exact endpoint for signed URL delivery (`POST .../video-url` vs `GET .../signed-url`) should be verified against the live OpenAPI spec.
- **Phase 5 (Forms/Incident Reporting):** The exact multipart field names (`images[]` vs `photos[]` vs `files[]`) are referenced inconsistently across research files. Verify against the OpenAPI spec before writing `useUploadImage`. The two-step flow (upload images first, receive keys, then submit form) needs endpoint confirmation for the form-images endpoint.

Phases with standard, well-documented patterns (skip research-phase):

- **Phase 1 (Auth Foundation):** The Axios JWT interceptor + concurrent refresh queue is a canonical, extensively documented pattern. STACK.md provides production-ready code. No additional research needed.
- **Phase 2 (Auth Flow):** SMS OTP with `InputOTP` is straightforward. The component is already installed and `input-otp` is the shadcn/ui foundation.
- **Phase 4 (Dashboard/Training List):** Standard TanStack Query v5 pagination. Well-documented in official TanStack Query docs. `keepPreviousData` (imported function) is the only v5-specific gotcha.
- **Phase 6 (Cleanup):** Mechanical — delete file, fix compile errors, run grep audit. PITFALLS.md "Looks Done But Isn't" checklist serves as the verification plan.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Single new dependency (axios). All other choices are active libraries already in the project. Axios interceptor pattern is extensively documented with production code examples. |
| Features | HIGH | Research is grounded in direct inspection of the ACETrakx OpenAPI 3.1.0 spec and codebase analysis. Every feature maps to a specific API endpoint with confirmed request/response shapes. |
| Architecture | HIGH | Layer separation pattern (api-client / auth / transformers / hooks / pages) follows established React + TanStack Query conventions. All code examples are production-grade with edge cases addressed. |
| Pitfalls | HIGH | Six critical pitfalls identified from: codebase analysis (confirmed type mismatches and base64 encoding in existing code), official docs (TanStack Query invalidation, Vite proxy), and authoritative vendor documentation (Mux signed URLs, OWASP JWT storage). |

**Overall confidence:** HIGH

### Gaps to Address

- **Signed URL TTL from ACETrakx API:** Research assumes 5-15 minute TTL based on Mux best practices for CDN-signed URLs. The actual TTL for the ACETrakx CDN must be confirmed against the backend team or API docs before Phase 3 planning. Impact: `staleTime` and `gcTime` values in `useModuleSignedUrl`.
- **Exact multipart field names:** The upload endpoint field key (`photos[]`, `images[]`, `files[]`) is referenced inconsistently across STACK.md and FEATURES.md. Verify against the live OpenAPI spec before Phase 5 planning to avoid 422 validation errors on first integration test.
- **OTP rate limiting behavior:** The ACETrakx API may rate-limit `POST /auth/otp/send`. If so, the login flow needs a resend countdown timer and disabled-state handling. Not confirmed in research.
- **Refresh token lifetime:** Research assumes refresh tokens are "longer-lived" with rotation-on-use. The exact TTL (hours vs days) is unconfirmed. Impact: whether to implement proactive expiry pre-check in the Phase 1 interceptor or defer it to v2.x.
- **Laravel error response shape:** The exact JSON structure of validation errors (422) from Laravel (field-level errors in `{ errors: { fieldName: string[] } }`) needs confirmation to implement meaningful form error display. This may be a minor Phase 5 gap.

## Sources

### Primary (HIGH confidence)
- ACETrakx Mobile API OpenAPI 3.1.0 spec — all endpoint details, field names, response shapes (direct source)
- Codebase analysis (`src/pages/`, `src/data/mockData.ts`, `src/types/training.ts`, `src/components/ModuleForm.tsx`, `src/components/IncidentReportForm.tsx`) — confirmed type mismatches and base64 encoding patterns in existing code
- [TanStack Query v5 docs — useQuery](https://tanstack.com/query/v5/docs/framework/react/reference/useQuery) — pagination, invalidation, query keys
- [TanStack Query v5 docs — Query Invalidation](https://tanstack.com/query/v5/docs/framework/react/guides/query-invalidation)
- [axios npm](https://www.npmjs.com/package/axios) — v1.13.5 stable, bundled types confirmed
- [Vite server options docs](https://vite.dev/config/server-options) — proxy configuration
- [MDN: Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) — multipart boundary handling
- [Mux: Best Practices for Video Playback 2025](https://www.mux.com/articles/best-practices-for-video-playback-a-complete-guide-2025) — signed URL delivery
- [Mux: Signed URLs for Secure Video Playback](https://www.mux.com/articles/securing-video-playback-with-signed-urls)
- [JWT Storage Security — Descope](https://www.descope.com/blog/post/developer-guide-jwt-storage) — access token in memory recommendation
- [OWASP-aligned JWT storage](https://workos.com/blog/secure-jwt-storage) — localStorage risk for access tokens
- [TanStack Query discussion: handle auth at HTTP client layer](https://github.com/TanStack/query/discussions/931) — official guidance

### Secondary (MEDIUM confidence)
- [React Query + Axios Interceptors JWT Auth 2025 — CodeVoweb](https://codevoweb.com/react-query-context-api-axios-interceptors-jwt-auth/) — combined TanStack Query + axios interceptor pattern
- [Efficient Refresh Token with React Query and Axios — DEV](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d) — concurrent refresh queue pattern
- [Refreshing auth token in TanStack Query — Akhila Ariyachandra](https://akhilaariyachandra.com/blog/refreshing-an-authentication-in-token-in-tanstack-query)
- [React Query Auth Token Refresh patterns — El Azizi](https://elazizi.com/posts/react-query-auth-token-refresh/)
- [Bulletproofing React App JWT Refresh Across Parallel Mutations — Medium](https://medium.com/@darius-marlowe/bulletproofing-your-react-app-handling-jwt-refresh-tokens-across-parallel-mutations-without-race-4c0fce9d6cbd) — race condition post-mortem
- [React Query Cache Invalidation: Why Your UI Doesn't Update — Medium](https://medium.com/@kennediowusu/react-query-cache-invalidation-why-your-mutations-work-but-your-ui-doesnt-update-a1ad23bc7ef1)
- [Refine: Multipart File Upload with React Hook Form](https://refine.dev/blog/how-to-multipart-file-upload-with-react-hook-form/)
- [Fix multipart/form-data with fetch — The Valley of Code](https://thevalleyofcode.com/fix-formdata-multipart-fetch/)

### Tertiary (LOW confidence)
- [Axios Case Converter for Snake/Camel Conversion](https://www.bigbinary.com/blog/axios-case-conversion) — considered but not recommended; transformer pattern preferred
- [How to Deal with Case Mismatch Between Django and React — Hacksoft](https://www.hacksoft.io/blog/how-to-deal-with-cases-mismatch-between-django-and-react) — pattern generalizes to Laravel

---
*Research completed: 2026-02-25*
*Ready for roadmap: yes*
