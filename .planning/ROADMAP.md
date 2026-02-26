# Roadmap: ACES Training Client

## Milestones

- ✅ **v1.0 Video Player Migration** — Phases 1-5 (shipped 2026-02-25)
- ✅ **v2.0 API Integration** — Phases 6-11 (shipped 2026-02-26)

## Phases

<details>
<summary>✅ v1.0 Video Player Migration (Phases 1-5) — SHIPPED 2026-02-25</summary>

- [x] **Phase 1: Foundation Setup** — Install HLS.js dependency and merge player CSS tokens and Tailwind config into the main app (completed 2026-02-25)
- [x] **Phase 2: Component Migration and Core Playback** — Copy player components into src/, build adapter with callback API, and deliver working HLS playback with quality selection and volume/timeline controls (completed 2026-02-25)
- [x] **Phase 3: Player Polish and Mobile Hardening** — Add keyboard shortcuts, auto-hide controls, error recovery, playback speed, touch events, and iOS Safari fallback (completed 2026-02-25)
- [x] **Phase 4: ModuleDetailPage Integration** — Wire HLS player into ModuleDetailPage, verify completion tracking, match design system, and validate responsive layout (completed 2026-02-25)
- [x] **Phase 5: Cleanup and video.js Removal** — Remove video.js dependency, old VideoPlayer component, and all associated CSS (completed 2026-02-25)

</details>

<details>
<summary>✅ v2.0 API Integration (Phases 6-11) — SHIPPED 2026-02-26</summary>

- [x] **Phase 6: API Foundation** — Axios client with JWT interceptors, token storage, API types, transformers, query key hierarchy, and dev proxy (2/2 plans, completed 2026-02-25)
- [x] **Phase 7: Authentication Flow** — SMS OTP login, session persistence, route guards, logout, and transparent token refresh (2/2 plans, completed 2026-02-26)
- [x] **Phase 8: Module Content** — Module detail from API with signed URLs, lifecycle management, video progress, quiz submission, and cache invalidation (2/2 plans, completed 2026-02-26)
- [x] **Phase 9: Dashboard and Training List** — Dashboard with live profile, team ranking, certificates, and paginated module lists (2/2 plans, completed 2026-02-26)
- [x] **Phase 10: Forms, Uploads, and Safety** — Multipart form/incident submission, safety resources, and loading/error states across all pages (4/4 plans, completed 2026-02-26)
- [x] **Phase 11: Cleanup and Validation** — Remove all mock data, verify no mock imports, clean TypeScript build (1/1 plan, completed 2026-02-26)

</details>

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation Setup | v1.0 | 1/1 | Complete | 2026-02-25 |
| 2. Component Migration | v1.0 | 2/2 | Complete | 2026-02-25 |
| 3. Player Polish | v1.0 | 2/2 | Complete | 2026-02-25 |
| 4. Integration | v1.0 | 1/1 | Complete | 2026-02-25 |
| 5. Cleanup | v1.0 | 1/1 | Complete | 2026-02-25 |
| 6. API Foundation | v2.0 | 2/2 | Complete | 2026-02-25 |
| 7. Authentication Flow | v2.0 | 2/2 | Complete | 2026-02-26 |
| 8. Module Content | v2.0 | 2/2 | Complete | 2026-02-26 |
| 9. Dashboard & Training | v2.0 | 2/2 | Complete | 2026-02-26 |
| 10. Forms & Safety | v2.0 | 4/4 | Complete | 2026-02-26 |
| 11. Cleanup & Validation | v2.0 | 1/1 | Complete | 2026-02-26 |

---
*Roadmap created: 2026-02-25*
*Last updated: 2026-02-26*
