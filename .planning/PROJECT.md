# ACES Training Client

## What This Is

A construction safety training platform (React/TypeScript/Vite) that delivers training modules with video content, forms, and quizzes to field workers. The app features a custom HLS.js video player with adaptive streaming, and is being integrated with the ACETrakx Mobile API backend to replace mock data with live data.

## Core Value

Workers can access and complete their assigned safety training modules — watching videos, filling forms, taking quizzes — through a reliable mobile-first interface connected to the ACETrakx backend.

## Current Milestone: v2.0 API Integration

**Goal:** Replace all mock data with real ACETrakx Mobile API calls, delivering a fully functional crew member experience connected to the backend.

**Target features:**
- SMS OTP authentication with JWT token management
- Live training module listing with pagination and filtering
- Module detail with multi-step content (video, PDF, form)
- Signed URL content delivery for video and PDF
- Server-side quiz submission and validation
- Form submission with multipart image upload
- Certificate listing from backend
- Incident reporting with photo upload
- Safety resources (references, documents, emergency contacts)
- User profile with live training stats

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ Training module listing and browsing — v1.0
- ✓ Module detail view with video/form/quiz content switching — v1.0
- ✓ Custom HLS.js video player with adaptive streaming and quality selection — v1.0
- ✓ Multi-step quiz system with 80% pass threshold — v1.0
- ✓ Dynamic form rendering from FormDefinition — v1.0
- ✓ Incident report form — v1.0
- ✓ Dashboard with progress tracking and team ranking — v1.0
- ✓ Responsive layout with desktop sidebar and mobile bottom nav — v1.0
- ✓ Safety reference page — v1.0
- ✓ User profile page — v1.0
- ✓ Login page UI — v1.0
- ✓ PWA support — v1.0
- ✓ Keyboard shortcuts, auto-hide controls, error recovery — v1.0
- ✓ Playback speed control, touch events, iOS Safari fallback — v1.0

### Active

<!-- Current scope. Building toward these. -->

- [ ] SMS OTP authentication flow replacing magic link mock
- [ ] JWT token storage, refresh rotation, and auth interceptor
- [ ] API client layer with base URL configuration
- [ ] Training module list from paginated API with status filtering
- [ ] Module detail with multi-step content resolution
- [ ] Signed URL fetching for video and PDF content
- [ ] Server-side quiz submission replacing client-side validation
- [ ] Form submission with multipart image upload
- [ ] Certificate listing from API
- [ ] Incident reporting via multipart API endpoint
- [ ] Safety references, documents, and emergency contacts from API
- [ ] User profile and team ranking from API
- [ ] Remove mock data layer entirely

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Department/Foreman admin views — crew member experience only for v2.0
- Notification system — backend supports it but no UI design yet
- Profile editing (PATCH /users/me) — read-only profile for now
- Offline support — requires Service Worker caching strategy, defer to v3
- Real-time updates / WebSockets — standard request/response sufficient

## Context

The ACETrakx Mobile API (OpenAPI 3.1.0, v2.0) is a Laravel-based backend providing:
- SMS OTP auth with JWT access/refresh tokens (rotation on refresh)
- BFF-style module endpoints (`/training/modules`) that wrap assignments into mobile-friendly shapes
- Signed URLs for video (HLS) and PDF content with TTL
- Server-side quiz validation with 80% pass threshold
- Multipart form image upload (not base64)
- Laravel-style pagination (links, meta with current_page/last_page/total)
- Role-based access (admin, foreman, crew_member) — only crew_member in scope

Key API differences from original mock data:
- Auth: OTP code (6-digit) instead of magic link
- Modules: Assignment-based with steps, not flat module objects
- Content: Signed URLs fetched on-demand, not static URLs
- Forms: `responses` key (not `formData`), image upload via separate endpoint
- Incidents: `title` field, `occurred_at` datetime, multipart photos, lat/lng
- Pagination: All list endpoints return `{ data, links, meta }`
- IDs: Integer (not string) for most entities

API base: `https://{host}/api` (configurable)

## Constraints

- **API Contract**: Must conform to the ACETrakx OpenAPI spec exactly — no custom endpoints
- **Auth**: JWT bearer token required on all endpoints except OTP send/verify
- **Content Delivery**: Video/PDF URLs are time-limited signed URLs — must fetch fresh URL before playback
- **File Upload**: Form images and incident photos use multipart/form-data, max 10MB each, max 5 files
- **Pagination**: Must handle paginated responses for modules, assignments, certificates, incidents

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Copy components from video-player/ into src/ | Keeps main app self-contained | ✓ Good (v1.0) |
| HLS.js directly instead of video.js | Cleaner, smaller bundle | ✓ Good (v1.0) |
| Maintain callback prop API on player | ModuleDetailPage depends on it | ✓ Good (v1.0) |
| Replace mock data completely (no fallback) | Clean codebase, API is the source of truth | — Pending |
| Skip department/admin views for v2.0 | Focus on crew member experience | — Pending |

---
*Last updated: 2026-02-25 after milestone v2.0 started*
