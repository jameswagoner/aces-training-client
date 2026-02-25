# Project Research Summary

**Project:** ACES Training Client — Video Player Migration
**Domain:** Video player migration (video.js to HLS.js) in React/TypeScript training platform
**Researched:** 2026-02-25
**Confidence:** HIGH

## Executive Summary

This project is a surgical component migration: replacing the video.js-based `VideoPlayer` with a custom HLS.js-based player that already exists as a working prototype in the `video-player/` directory. The research strongly confirms this is a well-charted path. HLS.js is the de facto standard for browser-based HLS streaming in 2025-2026, and the prototype already implements the core playback features (ABR, quality selection, volume, timeline, fullscreen, keyboard shortcuts, error recovery). The migration is primarily an integration task — copying four component files, bridging a callback API, and merging CSS/Tailwind design tokens — not a greenfield build.

The recommended approach is a phased adapter pattern: copy the `video-player/` components into `src/components/video-player/`, add the missing callback props (`onProgress`, `onPlay`, `onPause`, `onEnded`) that `ModuleDetailPage` depends on, wire them through a thin `HlsVideoPlayer` adapter component, then swap the import and remove video.js. This order ensures the old player remains as a rollback target until the new one is verified. The net result is a ~300KB reduction in bundle size and a player that supports adaptive bitrate streaming, manual quality selection, and proper React integration instead of video.js's imperative DOM manipulation.

The key risks are: (1) the missing callback API breaks module completion tracking silently if not addressed first, (2) HLS.js's default infinite back buffer causes memory leaks on long training videos, (3) iOS Safari requires special handling since HLS.js cannot use MSE on iOS, and (4) keyboard shortcut listeners scoped to `window` will conflict with quiz forms on the same page. All four have well-documented prevention strategies and low-to-medium recovery cost. There are also four must-build features (playback speed control, loading spinner, touch events, callback props) that the prototype lacks and that must be added during migration to avoid regression from the current video.js player.

## Key Findings

### Recommended Stack

The stack is minimal and well-validated. Only one new dependency is needed: `hls.js@^1.6.15`. Everything else (React 18, Vite, TypeScript, Tailwind, lucide-react) is already in the project and compatible. The `video-player/` prototype confirms the integration pattern works. No `@types/hls.js` package is needed — hls.js ships its own TypeScript definitions.

**Core technologies:**
- **hls.js ^1.6.15:** HLS adaptive bitrate streaming engine — half the bundle size of video.js, ships TypeScript types, active maintenance, already proven in the prototype
- **React 18 (existing):** UI framework — HLS.js integrates cleanly via `useRef` + `useEffect` with proper cleanup
- **lucide-react (existing):** Player control icons — already used throughout the app and in the prototype

**Critical version note:** Do NOT install `@types/hls.js` (deprecated stub) or use hls.js canary builds. Pin to `^1.6.15` stable.

### Expected Features

**Must have (table stakes / P1 — blocks video.js removal):**
- Play/pause, seek timeline, volume control, fullscreen toggle — already built in prototype
- Quality selection dropdown from HLS manifest levels — already built in prototype
- Keyboard shortcuts (Space, M, F, Arrow keys) — already built in prototype
- Error recovery for network/media errors — already built in prototype
- Non-HLS (MP4) fallback for existing mock data — already built in prototype
- **Callback props (onProgress, onPlay, onPause, onEnded)** — MUST BUILD, critical for ModuleDetailPage integration
- **Playback speed control (0.5x-2x)** — MUST BUILD, the old player had it
- **Loading spinner** — MUST BUILD, needed for HLS manifest load and rebuffering
- **Touch event support** — MUST BUILD, current prototype is mouse-only

**Should have (v1.x, after migration validated):**
- Resume playback where left off (localStorage) — high user value for interrupted field workers
- Closed captions / subtitles (WebVTT) — accessibility and multilingual crews
- Prevent seek-ahead for OSHA compliance — differentiator for compliance clients
- Auto-pause on tab switch — compliance signal
- Picture-in-Picture — low effort, useful for video + form workflows

**Defer (v2+):**
- Cross-device progress persistence — requires real backend auth
- Playback analytics / heatmaps — requires event tracking infrastructure
- Thumbnail preview on seek — requires server-side generation
- Offline playback — requires complex Service Worker HLS caching

**Anti-features (explicitly avoid):**
- DRM/encryption (near-zero piracy risk for safety training)
- Live streaming (different product)
- Social features (liability, moderation burden)
- Playback speed above 2x (defeats safety training purpose)

### Architecture Approach

The architecture follows a layered adapter pattern. The internal `VideoPlayer` (from `video-player/`) manages HLS.js lifecycle, play state, and sub-components. A thin `HlsVideoPlayer` adapter wraps it with the callback props `ModuleDetailPage` expects. Pages only import the adapter — never the internal components directly. This means `ModuleDetailPage` requires zero state logic changes: only an import swap.

**Major components:**
1. **HlsVideoPlayer (adapter)** — Public API for pages; bridges callback props to internal player
2. **VideoPlayer (internal)** — HLS.js lifecycle management, play/pause, fullscreen, controls visibility, keyboard shortcuts
3. **VideoTimeline** — Seek bar with drag support, hover tooltip, buffer visualization
4. **VolumeControl** — Volume slider with mute toggle, hover-expand interaction
5. **QualitySelector** — Dropdown for ABR quality level selection from HLS manifest

**Key patterns:**
- Adapter component for API compatibility (preserves `ModuleDetailPage` contract)
- CSS token bridge (copy `--player-*` custom properties and Tailwind `player.*` tokens)
- Copy components into main app (avoid cross-package import anti-pattern)
- Keep old player as rollback target until new player is verified

### Critical Pitfalls

1. **Missing callback API breaks module completion silently** — The prototype has no `onProgress`/`onEnded` props. Without them, quizzes never unlock. Fix: add callback props to internal `VideoPlayer` before any integration work.
2. **HLS.js infinite back buffer causes memory leaks** — Default `backBufferLength: Infinity` accumulates memory on long training videos. Fix: set `backBufferLength: 30` and `maxBufferLength: 30` in HLS config.
3. **iOS Safari requires special handling** — `Hls.isSupported()` returns `false` on all iOS browsers. Quality selector must be hidden; `playsInline` attribute is required. Fix: test on real iOS device early; accept native HLS quality adaptation.
4. **HLS.js cleanup race condition on navigation** — The prototype sets `src` on the `<video>` element AND uses HLS.js, causing double-source conflicts. Fix: remove `src` attribute from `<video>`, add `hls.stopLoad()` before `hls.destroy()`.
5. **Keyboard shortcuts fire globally** — Current listeners on `window` will trigger during quiz forms (Space pauses video while answering questions). Fix: scope event listeners to player container ref.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation and Dependency Setup
**Rationale:** Pure additive changes with zero risk to existing functionality. Must come first because all subsequent phases depend on hls.js being available and CSS tokens resolving.
**Delivers:** Build-ready project with hls.js dependency, player CSS tokens, and Tailwind config merged.
**Addresses:** Dependency installation, CSS token bridge, Tailwind animation merging.
**Avoids:** Pitfall 4 (orphaned CSS) by establishing new CSS tokens before any component work.

### Phase 2: Component Migration and Adapter Integration
**Rationale:** This is the core migration work. Depends on Phase 1 (hls.js must be installed, CSS tokens must exist). The adapter pattern means `ModuleDetailPage` changes are minimal (import swap only). All four MUST BUILD features (callbacks, speed control, spinner, touch events) belong here because they are prerequisites for parity with the old player.
**Delivers:** Working HLS.js player in the main app with full callback API parity, playback speed control, loading spinner, and touch support.
**Addresses:** All P1 features from FEATURES.md; adapter pattern from ARCHITECTURE.md.
**Avoids:** Pitfall 1 (missing callbacks), Pitfall 2 (memory leak — set buffer config), Pitfall 5 (cleanup race condition — fix double source assignment).

### Phase 3: Mobile and Cross-Browser Hardening
**Rationale:** iOS Safari, touch gestures, and keyboard scoping are important but should not block the core migration. Addressing them after Phase 2 means the player is already functional and these are incremental improvements with clear test criteria.
**Delivers:** iOS-compatible player, properly scoped keyboard shortcuts, touch-friendly volume/timeline controls.
**Addresses:** Touch gesture enhancement, iOS Safari fallback polish, keyboard event scoping.
**Avoids:** Pitfall 3 (iOS Safari breaks), keyboard shortcut conflicts with forms.

### Phase 4: Cleanup and Optimization
**Rationale:** Remove video.js only after the new player is verified working across browsers and devices. This is the "burn the boats" phase — no rollback after this.
**Delivers:** video.js fully removed (dependency + ~170 lines of custom CSS), bundle size reduced by ~300KB, hls.js optionally code-split with `React.lazy()`.
**Addresses:** video.js removal, dead CSS cleanup, bundle optimization.
**Avoids:** Pitfall 4 (orphaned CSS — systematic removal checklist), Anti-Pattern 4 (removing old player before new one is verified).

### Phase Ordering Rationale

- **Phases 1-2 are strictly sequential:** Phase 2 cannot start without Phase 1's dependency and CSS setup.
- **Phases 2-3 could overlap** but sequential is safer: the adapter integration in Phase 2 should be verified on desktop before adding mobile/cross-browser complexity.
- **Phase 4 must be last:** Removing video.js is irreversible in practice (large diff, CSS cleanup). The old player must remain as a rollback target through Phases 2-3.
- **All four MUST BUILD features are in Phase 2** because they are required for API parity — without them, `ModuleDetailPage` functionality regresses.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Component Migration):** The callback prop wiring and `timeupdate` throttling need careful implementation. The double-source assignment bug in the prototype must be understood before fixing. Recommend `/gsd:research-phase` for the adapter integration details.
- **Phase 3 (Mobile/Cross-Browser):** iOS Safari behavior with native HLS, touch event vs. pointer event tradeoffs, and vendor-prefixed fullscreen API need device-specific testing context.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation):** Standard npm install, CSS copy, Tailwind config merge. Well-documented, no research needed.
- **Phase 4 (Cleanup):** Mechanical removal. The "Looks Done But Isn't" checklist from PITFALLS.md provides a complete verification plan.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Only one new dependency (hls.js). Already validated in the prototype. Version pinned, types included, no alternatives needed. |
| Features | HIGH | Clear separation between what exists (9 features), what must be built (4 features), and what to defer. Informed by competitor analysis and field deployment context. |
| Architecture | HIGH | Based on direct codebase analysis of both projects. Component boundaries, data flow, and import paths are all verified against actual source code. |
| Pitfalls | HIGH | Sourced from official hls.js GitHub issues, Mux engineering blog (first-hand performance data), and direct prototype code analysis. All pitfalls have verified prevention strategies. |

**Overall confidence:** HIGH

### Gaps to Address

- **Real HLS stream testing:** All mock data uses MP4 URLs. HLS.js quality selection, buffer visualization, and ABR have NOT been tested in the main app context. Add at least one `.m3u8` mock URL during Phase 2 development.
- **iOS device testing:** No iOS testing has occurred. Phase 3 needs access to a real iOS device or simulator. The `playsInline` attribute and vendor-prefixed fullscreen behavior cannot be verified otherwise.
- **`timeupdate` throttling specifics:** The current video.js player fires `onProgress` on every `timeupdate` event (4-15 times/second), causing excessive re-renders. The new player should throttle to once per second, but the exact throttling approach (requestAnimationFrame, debounce, or sample-and-compare) needs to be decided during implementation.
- **Keyboard shortcut scoping approach:** The prototype uses `window` event listeners. The fix (scoping to container ref) requires deciding whether to use `tabIndex` on the container or a focus-management approach. This is a small decision but affects accessibility.
- **Bundle code-splitting strategy:** Whether to use `React.lazy()` for the entire `HlsVideoPlayer` or a dynamic `import('hls.js')` inside the effect needs a build analysis to determine the actual impact. This can be deferred to Phase 4.

## Sources

### Primary (HIGH confidence)
- [hls.js GitHub repository](https://github.com/video-dev/hls.js) — API patterns, browser support, error recovery
- [hls.js npm package](https://www.npmjs.com/package/hls.js) — v1.6.15 stable, built-in TypeScript types
- [Mux: HLS.js cautionary tale on QoE and memory](https://www.mux.com/blog/an-hls-js-cautionary-tale-qoe-and-video-player-memory) — memory leak prevention (backBufferLength)
- [hls.js GitHub issues: memory leaks (#1220, #780), iOS support (#3998), quality level behavior (#2143, #5082, #3336)](https://github.com/video-dev/hls.js/issues) — pitfall documentation
- [W3C WAI Media Accessibility](https://www.w3.org/WAI/media/av/player/) — WCAG video player requirements
- Direct codebase analysis of both projects — component boundaries, API contracts, CSS tokens, dependency versions

### Secondary (MEDIUM confidence)
- [Mux blog: What is a video playback engine](https://www.mux.com/blog/what-is-a-video-playback-engine) — hls.js bundle size comparison
- [hls.js bundle optimization (#4936)](https://github.com/video-dev/hls.js/issues/4936) — hls.light build savings
- [SC Training (SafetyCulture)](https://training.safetyculture.com/features/) — competitor feature analysis
- [DVI Group: Video training on construction sites](https://www.thedvigroup.com/video-production-blog/video-training-deployment-construction-sites/) — field deployment context

### Tertiary (LOW confidence)
- [VideoSDK HLS.js 2025 Guide](https://www.videosdk.live/developer-hub/hls/hls-js) — general HLS.js landscape (commercial blog)
- [Apptha: Best HLS Players 2026](https://www.apptha.com/blog/hls-video-players-for-streaming/) — competitive player landscape

---
*Research completed: 2026-02-25*
*Ready for roadmap: yes*
