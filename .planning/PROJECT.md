# ACES Training Client

## What This Is

A construction safety training platform (React/TypeScript/Vite) fully integrated with the ACETrakx Mobile API. Workers authenticate via SMS OTP, browse paginated training modules, watch signed-URL video content, complete server-graded quizzes, submit forms with photo uploads, report incidents, and view safety resources — all backed by live API data with no mock data remaining.

## Core Value

Workers can access and complete their assigned safety training modules — watching videos, filling forms, taking quizzes — through a reliable mobile-first interface connected to the ACETrakx backend.

## Current State

Shipped v2.0 API Integration. 9,923 LOC TypeScript across 79 files. All mock data removed.
Tech stack: Vite, React 18, TypeScript, TanStack Query v5, Axios, HLS.js, shadcn/ui, Tailwind CSS, react-hook-form + Zod.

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
- ✓ SMS OTP authentication with JWT token management — v2.0
- ✓ JWT token storage, refresh rotation, concurrent 401 queue — v2.0
- ✓ API client with Vite dev proxy and base URL config — v2.0
- ✓ Paginated training module list with server-side status filtering — v2.0
- ✓ Module detail with signed URL video/PDF and multi-step content — v2.0
- ✓ Server-side quiz grading replacing client-side validation — v2.0
- ✓ Form submission with multipart photo upload — v2.0
- ✓ Certificate listing from API with pagination — v2.0
- ✓ Incident reporting via multipart with title, severity, photos — v2.0
- ✓ Safety references, documents, and emergency contacts from API — v2.0
- ✓ User profile and team ranking from API — v2.0
- ✓ Mock data layer completely removed — v2.0
- ✓ Page-specific skeleton loaders and error states with retry — v2.0
- ✓ Per-field 422 validation error display — v2.0

### Active

<!-- Current scope. Building toward these. -->

(None yet — define with `/gsd:new-milestone`)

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
| Replace mock data completely (no fallback) | Clean codebase, API is the source of truth | ✓ Good (v2.0) |
| Skip department/admin views for v2.0 | Focus on crew member experience | ✓ Good (v2.0) |
| Access token in memory, refresh in localStorage | Prevents XSS access to refresh token | ✓ Good (v2.0) |
| Axios interceptor with concurrent refresh queue | Prevents duplicate refresh calls on parallel 401s | ✓ Good (v2.0) |
| useInfiniteQuery for training, useQuery for dashboard | Dashboard needs 1 page, training needs pagination | ✓ Good (v2.0) |
| Server-side quiz grading with correctAnswer: -1 sentinel | Client can't cheat, cleaner separation | ✓ Good (v2.0) |
| File objects + createObjectURL instead of base64 | 33% less memory, synchronous preview | ✓ Good (v2.0) |

---
*Last updated: 2026-02-26 after v2.0 milestone*
