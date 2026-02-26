# Requirements: ACES Training Client -- v2.0 API Integration

**Defined:** 2026-02-25
**Core Value:** Workers can access and complete assigned safety training through a mobile-first interface connected to ACETrakx backend

## v2.0 Requirements

Requirements for API integration milestone. Each maps to roadmap phases.

### Auth Foundation

- [x] **AUTH-01**: Axios HTTP client configured with base URL from environment variable
- [x] **AUTH-02**: Request interceptor attaches JWT bearer token to every authenticated request
- [x] **AUTH-03**: Response interceptor detects 401 and triggers token refresh with concurrent request queue
- [x] **AUTH-04**: Access token stored in memory (module-scoped variable), refresh token in localStorage
- [x] **AUTH-05**: API response type definitions created matching ACETrakx OpenAPI spec shapes
- [x] **AUTH-06**: Transformer functions convert API response shapes to existing UI types
- [x] **AUTH-07**: Centralized query key hierarchy defined for all API endpoints
- [x] **AUTH-08**: Vite dev proxy configured for API requests during development

### Authentication Flow

- [x] **FLOW-01**: User can enter phone number and receive SMS OTP code
- [x] **FLOW-02**: User can enter 6-digit OTP code to authenticate and receive JWT tokens
- [x] **FLOW-03**: User session persists across page refresh via refresh token in localStorage
- [x] **FLOW-04**: Unauthenticated users are redirected to login page via route guards
- [x] **FLOW-05**: User can log out, clearing tokens and React Query cache
- [x] **FLOW-06**: Expired access token is transparently refreshed without user interaction

### Module Content

- [x] **MODC-01**: User can view module detail with steps from API
- [x] **MODC-02**: Video player receives fresh signed URL fetched immediately before playback
- [x] **MODC-03**: PDF content uses signed URL fetched on demand
- [x] **MODC-04**: Module start lifecycle called when user begins a pending module
- [x] **MODC-05**: Video progress reported to API with debouncing (max once per 8 seconds)
- [x] **MODC-06**: Quiz answers submitted to server for validation (replacing client-side scoring)
- [x] **MODC-07**: Module completion called after quiz pass or form submission
- [x] **MODC-08**: Form definition fetched from API for form-type module steps
- [x] **MODC-09**: Module completion invalidates module list, module detail, certificates, and profile query caches

### Dashboard and Training List

- [x] **DASH-01**: Dashboard displays user profile from API with real training stats
- [x] **DASH-02**: Dashboard displays team ranking from API
- [x] **DASH-03**: Dashboard displays active modules from paginated API response
- [x] **DASH-04**: Dashboard displays recent certificates from API
- [x] **DASH-05**: Training page lists all modules from paginated API with status filtering
- [x] **DASH-06**: Training page supports pagination (load more or page navigation)

### Forms and Uploads

- [x] **FORM-01**: Form images uploaded via multipart endpoint before form submission
- [x] **FORM-02**: Form submission sends responses to API with uploaded image paths
- [x] **FORM-03**: Incident report submitted via multipart with photo attachments
- [x] **FORM-04**: Incident form fields match API contract (title, occurred_at ISO datetime, lat/lng, severity enum)
- [x] **FORM-05**: Photo state uses File objects with createObjectURL preview (not base64)

### Safety and Profile

- [x] **SAFE-01**: Safety page displays references from API
- [x] **SAFE-02**: Safety page displays documents with signed download URLs
- [x] **SAFE-03**: Safety page displays emergency contacts from API
- [x] **SAFE-04**: Profile page displays user data from API
- [x] **SAFE-05**: Certificate list on profile page comes from paginated API

### Loading and Error States

- [x] **UX-01**: All data-fetching pages show loading skeletons during initial fetch
- [x] **UX-02**: API errors display user-friendly error messages with retry option
- [x] **UX-03**: Form validation errors from API (422) display per-field error messages

### Cleanup

- [x] **CLEN-01**: mockData.ts deleted from src/data/
- [x] **CLEN-02**: No file in src/ imports from mockData
- [x] **CLEN-03**: All mock-specific type fields removed or updated to match API shapes
- [x] **CLEN-04**: App builds successfully with zero TypeScript errors after mock removal

## v3 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Profile Management

- **PROF-01**: User can edit profile fields (name, email, phone, avatar)

### Notifications

- **NOTF-01**: User sees unread notification count on bell icon
- **NOTF-02**: User can view notification list
- **NOTF-03**: User can mark notifications as read

### Offline Support

- **OFFL-01**: Training modules cached for offline viewing via Service Worker
- **OFFL-02**: Form submissions queued when offline and synced when reconnected

### Admin Views

- **ADMN-01**: Foreman can view department training assignments
- **ADMN-02**: Foreman can view individual user's assignment progress

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Profile editing (PATCH /users/me) | No UI design exists; read-only for v2.0 |
| Notification system | Backend supports it but no UX design; bell icon stays inactive |
| Department/foreman admin views | Crew member experience only for v2.0 |
| Offline content caching | Service Worker complexity; separate architecture needed |
| Real-time WebSocket updates | React Query refetch-on-focus is sufficient |
| HttpOnly cookie auth | Requires backend CORS coordination; in-memory token is pragmatic |
| Global loading spinner | Per-section skeletons are better UX |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 6 | Complete |
| AUTH-02 | Phase 6 | Complete |
| AUTH-03 | Phase 6 | Complete |
| AUTH-04 | Phase 6 | Complete |
| AUTH-05 | Phase 6 | Complete |
| AUTH-06 | Phase 6 | Complete |
| AUTH-07 | Phase 6 | Complete |
| AUTH-08 | Phase 6 | Complete |
| FLOW-01 | Phase 7 | Complete |
| FLOW-02 | Phase 7 | Complete |
| FLOW-03 | Phase 7 | Complete |
| FLOW-04 | Phase 7 | Complete |
| FLOW-05 | Phase 7 | Complete |
| FLOW-06 | Phase 7 | Complete |
| MODC-01 | Phase 8 | Complete |
| MODC-02 | Phase 8 | Complete |
| MODC-03 | Phase 8 | Complete |
| MODC-04 | Phase 8 | Complete |
| MODC-05 | Phase 8 | Complete |
| MODC-06 | Phase 8 | Complete |
| MODC-07 | Phase 8 | Complete |
| MODC-08 | Phase 8 | Complete |
| MODC-09 | Phase 8 | Complete |
| DASH-01 | Phase 9 | Complete |
| DASH-02 | Phase 9 | Complete |
| DASH-03 | Phase 9 | Complete |
| DASH-04 | Phase 9 | Complete |
| DASH-05 | Phase 9 | Complete |
| DASH-06 | Phase 9 | Complete |
| FORM-01 | Phase 10 | Complete |
| FORM-02 | Phase 10 | Complete |
| FORM-03 | Phase 10 | Complete |
| FORM-04 | Phase 10 | Complete |
| FORM-05 | Phase 10 | Complete |
| SAFE-01 | Phase 10 | Complete |
| SAFE-02 | Phase 10 | Complete |
| SAFE-03 | Phase 10 | Complete |
| SAFE-04 | Phase 10 | Complete |
| SAFE-05 | Phase 10 | Complete |
| UX-01 | Phase 10 | Complete |
| UX-02 | Phase 10 | Complete |
| UX-03 | Phase 10 | Complete |
| CLEN-01 | Phase 11 | Complete |
| CLEN-02 | Phase 11 | Complete |
| CLEN-03 | Phase 11 | Complete |
| CLEN-04 | Phase 11 | Complete |

**Coverage:**
- v2.0 requirements: 46 total
- Mapped to phases: 46
- Unmapped: 0

---
*Requirements defined: 2026-02-25*
*Last updated: 2026-02-25 after roadmap creation*
