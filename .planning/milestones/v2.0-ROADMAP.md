# Roadmap: ACES Training Client

## Milestones

- [x] **v1.0 Video Player Migration** - Phases 1-5 (shipped 2026-02-25)
- [ ] **v2.0 API Integration** - Phases 6-11 (in progress)

## Phases

<details>
<summary>v1.0 Video Player Migration (Phases 1-5) - SHIPPED 2026-02-25</summary>

- [x] **Phase 1: Foundation Setup** - Install HLS.js dependency and merge player CSS tokens and Tailwind config into the main app (completed 2026-02-25)
- [x] **Phase 2: Component Migration and Core Playback** - Copy player components into src/, build adapter with callback API, and deliver working HLS playback with quality selection and volume/timeline controls (completed 2026-02-25)
- [x] **Phase 3: Player Polish and Mobile Hardening** - Add keyboard shortcuts, auto-hide controls, error recovery, playback speed, touch events, and iOS Safari fallback (completed 2026-02-25)
- [x] **Phase 4: ModuleDetailPage Integration** - Wire HLS player into ModuleDetailPage, verify completion tracking, match design system, and validate responsive layout (completed 2026-02-25)
- [x] **Phase 5: Cleanup and video.js Removal** - Remove video.js dependency, old VideoPlayer component, and all associated CSS (completed 2026-02-25)

</details>

### v2.0 API Integration

- [ ] **Phase 6: API Foundation** - Axios client with JWT interceptors, token storage, API types, transformers, query key hierarchy, and dev proxy
- [ ] **Phase 7: Authentication Flow** - SMS OTP login, session persistence, route guards, logout, and transparent token refresh
- [ ] **Phase 8: Module Content** - Module detail from API with signed URLs, lifecycle management, video progress, quiz submission, and cache invalidation
- [ ] **Phase 9: Dashboard and Training List** - Dashboard with live profile, team ranking, certificates, and paginated module lists
- [x] **Phase 10: Forms, Uploads, and Safety** - Multipart form/incident submission, safety resources, and loading/error states across all pages (completed 2026-02-26)
- [x] **Phase 11: Cleanup and Validation** - Remove all mock data, verify no mock imports, clean TypeScript build (completed 2026-02-26)

## Phase Details

### Phase 6: API Foundation
**Goal**: The API client infrastructure is operational -- authenticated requests attach JWT tokens, 401 responses trigger transparent refresh with a concurrent request queue, and API responses transform cleanly into existing UI types
**Depends on**: Phase 5 (v1.0 complete)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08
**Success Criteria** (what must be TRUE):
  1. An API request made through the Axios client includes the JWT bearer token in the Authorization header
  2. When the access token expires, a 401 response triggers a single token refresh and retries all queued requests without user interaction or duplicate refresh calls
  3. API response data (snake_case, integer IDs, paginated envelopes) is transformed into the existing camelCase UI types before reaching any component
  4. The Vite dev server proxies API requests to the backend without CORS errors during development
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md -- Axios client with JWT interceptors, token storage, Vite dev proxy, and QueryClient config
- [x] 06-02-PLAN.md -- API response types, transformer functions, and query key hierarchy

### Phase 7: Authentication Flow
**Goal**: Users can authenticate via SMS OTP code and navigate the app with protected routes -- unauthenticated users are redirected to login, sessions persist across page refresh, and logout clears all state
**Depends on**: Phase 6
**Requirements**: FLOW-01, FLOW-02, FLOW-03, FLOW-04, FLOW-05, FLOW-06
**Success Criteria** (what must be TRUE):
  1. User can enter their phone number on the login page and receive an SMS OTP code
  2. User can enter the 6-digit OTP code and be authenticated, landing on the dashboard
  3. User can close and reopen the browser tab and remain logged in without re-entering credentials
  4. Navigating to any protected page while unauthenticated redirects to the login page
  5. User can log out from the app, which clears tokens and returns to the login page
**Plans**: 2 plans

Plans:
- [ ] 07-01-PLAN.md -- AuthContext with session bootstrap, auth failure callback, ProtectedRoute, and App.tsx route guards
- [ ] 07-02-PLAN.md -- LoginPage two-step SMS OTP flow (phone entry + 6-digit code verification)

### Phase 8: Module Content
**Goal**: Users can view and complete training modules backed by the live API -- video plays from signed URLs, progress is tracked server-side, quizzes are graded by the server, and completion updates propagate across the app
**Depends on**: Phase 7
**Requirements**: MODC-01, MODC-02, MODC-03, MODC-04, MODC-05, MODC-06, MODC-07, MODC-08, MODC-09
**Success Criteria** (what must be TRUE):
  1. User can open a module and see its steps (video, PDF, form, quiz) populated from the API
  2. Video content plays from a freshly fetched signed URL without 403 errors, and PDF content opens from a signed URL
  3. Watching a video reports progress to the API (debounced, no more than once per 8 seconds) and quiz answers are submitted to the server for grading
  4. Completing a module (quiz pass or form submission) updates the module status, and the dashboard, module list, certificates, and profile all reflect the change without manual refresh
**Plans**: 2 plans

Plans:
- [ ] 08-01-PLAN.md -- React Query hooks for module detail, signed URLs, and lifecycle mutations (start, progress, quiz, complete)
- [ ] 08-02-PLAN.md -- Refactor ModuleDetailPage and ModuleQuiz to use API hooks with server-side quiz grading

### Phase 9: Dashboard and Training List
**Goal**: Users can browse the dashboard and training list with real data from the API -- profile stats, team ranking, active modules, certificates, and paginated module browsing all come from live endpoints
**Depends on**: Phase 8
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06
**Success Criteria** (what must be TRUE):
  1. Dashboard displays the user's real name, training stats (completed count, progress percentage), and team ranking from the API
  2. Dashboard shows active modules and recent certificates fetched from the API, not mock data
  3. Training page lists all modules from the API with working status filters (all, pending, in progress, complete, overdue)
  4. Training page supports pagination -- user can load additional pages of modules beyond the initial set
**Plans**: 2 plans

Plans:
- [ ] 09-01-PLAN.md -- Query hooks for profile, team ranking, paginated modules, and certificates
- [ ] 09-02-PLAN.md -- Refactor DashboardPage and TrainingPage to use API hooks with pagination

### Phase 10: Forms, Uploads, and Safety
**Goal**: Users can submit forms with photo attachments, report incidents with photos, view safety resources, and see proper loading and error states throughout the app
**Depends on**: Phase 9
**Requirements**: FORM-01, FORM-02, FORM-03, FORM-04, FORM-05, SAFE-01, SAFE-02, SAFE-03, SAFE-04, SAFE-05, UX-01, UX-02, UX-03
**Success Criteria** (what must be TRUE):
  1. User can attach photos to a training form (using device camera or file picker) and submit the form with images uploaded via multipart to the API
  2. User can submit an incident report with title, date/time, severity, location, description, and photo attachments -- all sent to the API via multipart
  3. Safety page displays references, downloadable documents (via signed URLs), and emergency contacts from the API
  4. Profile page displays user data and paginated certificates from the API
  5. All data-fetching pages show loading skeletons during initial load, display user-friendly error messages with retry on failure, and show per-field validation errors from 422 responses
**Plans**: 4 plans

Plans:
- [ ] 10-01-PLAN.md -- Safety query hooks, form/incident multipart mutation hooks, paginated certificates
- [ ] 10-02-PLAN.md -- ErrorState component, page-specific loading skeletons, 422 validation error parser
- [ ] 10-03-PLAN.md -- ModuleForm/IncidentReportForm File object refactor + SafetyPage/ProfilePage API wiring
- [ ] 10-04-PLAN.md -- Skeleton loading and error states for DashboardPage, TrainingPage, ModuleDetailPage

### Phase 11: Cleanup and Validation
**Goal**: All mock data is removed from the codebase -- no mock imports remain, types match API shapes, and the app builds cleanly as a fully API-backed application
**Depends on**: Phase 10
**Requirements**: CLEN-01, CLEN-02, CLEN-03, CLEN-04
**Success Criteria** (what must be TRUE):
  1. The file src/data/mockData.ts does not exist in the repository
  2. No file in src/ imports from mockData -- searching the codebase returns zero matches
  3. The app builds with zero TypeScript errors and all pages render correctly with API data
**Plans**: 1 plan

Plans:
- [ ] 11-01-PLAN.md -- Delete mock data, remove mock-specific type fields, and validate clean build

## Progress

**Execution Order:**
Phases execute in numeric order: 6 -> 7 -> 8 -> 9 -> 10 -> 11

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation Setup | v1.0 | 1/1 | Complete | 2026-02-25 |
| 2. Component Migration | v1.0 | 2/2 | Complete | 2026-02-25 |
| 3. Player Polish | v1.0 | 2/2 | Complete | 2026-02-25 |
| 4. Integration | v1.0 | 1/1 | Complete | 2026-02-25 |
| 5. Cleanup | v1.0 | 1/1 | Complete | 2026-02-25 |
| 6. API Foundation | v2.0 | 2/2 | Complete | 2026-02-25 |
| 7. Authentication Flow | v2.0 | 0/2 | Not started | - |
| 8. Module Content | v2.0 | 0/? | Not started | - |
| 9. Dashboard and Training List | v2.0 | 0/? | Not started | - |
| 10. Forms, Uploads, and Safety | 4/4 | Complete    | 2026-02-26 | - |
| 11. Cleanup and Validation | 1/1 | Complete    | 2026-02-26 | - |

---
*Roadmap created: 2026-02-25*
*Last updated: 2026-02-25*
