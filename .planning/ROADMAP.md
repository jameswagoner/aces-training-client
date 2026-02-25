# Roadmap: ACES Training Client -- Video Player Migration

## Overview

Replace the video.js-based VideoPlayer with a custom HLS.js player from `video-player/`, delivering adaptive bitrate streaming, quality selection, and mobile-optimized controls to construction field workers. The migration follows a safe progression: establish dependencies, copy and adapt components with core playback, add polish and mobile hardening, integrate into ModuleDetailPage with completion tracking verification, then remove video.js only after the new player is fully verified.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation Setup** - Install HLS.js dependency and merge player CSS tokens and Tailwind config into the main app (completed 2026-02-25)
- [x] **Phase 2: Component Migration and Core Playback** - Copy player components into src/, build adapter with callback API, and deliver working HLS playback with quality selection and volume/timeline controls (completed 2026-02-25)
- [x] **Phase 3: Player Polish and Mobile Hardening** - Add keyboard shortcuts, auto-hide controls, error recovery, playback speed, touch events, and iOS Safari fallback (completed 2026-02-25)
- [x] **Phase 4: ModuleDetailPage Integration** - Wire HLS player into ModuleDetailPage, verify completion tracking, match design system, and validate responsive layout (completed 2026-02-25)
- [x] **Phase 5: Cleanup and video.js Removal** - Remove video.js dependency, old VideoPlayer component, and all associated CSS (completed 2026-02-25)

## Phase Details

### Phase 1: Foundation Setup
**Goal**: The main app is build-ready for HLS.js player components -- all dependencies installed, CSS tokens resolved, Tailwind config extended
**Depends on**: Nothing (first phase)
**Requirements**: FOUN-01, FOUN-02, FOUN-03
**Success Criteria** (what must be TRUE):
  1. Running `npm install` succeeds and `hls.js` appears in node_modules with TypeScript types available
  2. Player CSS custom properties (--player-*) resolve correctly when referenced in a component's styles
  3. Tailwind classes using player color tokens (e.g., `bg-player-controls`) compile without error
**Plans:** 1 plan

Plans:
- [ ] 01-01-PLAN.md -- Install hls.js, merge player CSS tokens, extend Tailwind config

### Phase 2: Component Migration and Core Playback
**Goal**: A working HLS.js video player renders in the app with play/pause, seek, volume, quality selection, buffering indicator, and the callback API that ModuleDetailPage needs
**Depends on**: Phase 1
**Requirements**: COMP-01, COMP-02, COMP-03, COMP-04, COMP-05, PLAY-01, PLAY-02, PLAY-03, PLAY-04, PLAY-05, PLAY-06, PLAY-07, PLAY-11, MUST-01, MUST-03, BUGP-01, BUGP-02
**Success Criteria** (what must be TRUE):
  1. User can play and pause a video using the player button or by clicking the video area
  2. User can seek through the video timeline and sees buffered ranges visualized on the progress bar
  3. User can adjust volume with a slider and toggle mute on/off
  4. User can toggle fullscreen mode
  5. User can select video quality (Auto, 720p, 1080p, 4K) from a dropdown when viewing HLS content, and quality switches without interrupting playback
  6. Non-HLS content (MP4 mock URLs) plays correctly through native video fallback
  7. The player exposes onProgress, onPlay, onPause, and onEnded callbacks that fire correctly during playback
  8. A loading spinner displays during initial HLS manifest parse and during rebuffering events
**Plans:** 2 plans

Plans:
- [ ] 02-01-PLAN.md -- Copy player components, fix double-source bug, add backBufferLength, strip Phase 3 features
- [ ] 02-02-PLAN.md -- Add callback props (onProgress/onPlay/onPause/onEnded) and loading spinner

### Phase 3: Player Polish and Mobile Hardening
**Goal**: The player handles edge cases gracefully -- keyboard shortcuts work without interfering with other page elements, controls auto-hide during playback, errors recover automatically, playback speed is adjustable, touch events work on mobile, and iOS Safari degrades gracefully
**Depends on**: Phase 2
**Requirements**: PLAY-08, PLAY-09, PLAY-10, PLAY-12, MUST-02, MUST-04, BUGP-03
**Success Criteria** (what must be TRUE):
  1. User can control the player with keyboard shortcuts (Space for play/pause, M for mute, F for fullscreen, arrow keys for seek) and these shortcuts do NOT fire when a quiz form or other input has focus
  2. Player controls fade out after a few seconds of playback inactivity and reappear when the user moves mouse or touches screen
  3. Player automatically recovers from transient network errors and media decode errors without requiring a page reload
  4. User can select playback speed (0.5x, 1x, 1.25x, 1.5x, 2x) and video plays at the selected rate
  5. All player controls (timeline scrub, volume, quality selector, play/pause) respond to touch events on mobile devices
  6. On iOS Safari, video plays using native HLS support with graceful UX when quality selection is unavailable
**Plans:** 2 plans

Plans:
- [ ] 03-01-PLAN.md -- Keyboard shortcuts with focus guard, auto-hide controls, enhanced error recovery
- [ ] 03-02-PLAN.md -- Speed control selector, touch events for mobile, iOS Safari fallback with playsInline

### Phase 4: ModuleDetailPage Integration
**Goal**: The new HLS player is fully wired into ModuleDetailPage, completion tracking works end-to-end, and the player visually matches the existing app design system across desktop and mobile layouts
**Depends on**: Phase 3
**Requirements**: INTG-01, INTG-02, INTG-03, INTG-04
**Success Criteria** (what must be TRUE):
  1. ModuleDetailPage renders the new HLS player instead of the old video.js player with no code changes to completion tracking logic
  2. Watching a video to completion correctly triggers quiz unlocking (the onEnded/onProgress callbacks drive the existing unlock flow)
  3. Player colors, spacing, and border-radius match the app's shadcn/Tailwind design tokens -- no visual inconsistency with surrounding UI
  4. Player renders correctly within the desktop sidebar layout and the mobile bottom-nav layout without overflow or control clipping
**Plans:** 1 plan

Plans:
- [ ] 04-01-PLAN.md -- Swap VideoPlayer import in ModuleDetailPage from video.js to HLS.js player

### Phase 5: Cleanup and video.js Removal
**Goal**: video.js is completely removed from the project -- no dependency, no component file, no CSS selectors, no type imports -- resulting in a smaller bundle and a single video playback path
**Depends on**: Phase 4
**Requirements**: CLEN-01, CLEN-02, CLEN-03, CLEN-04
**Success Criteria** (what must be TRUE):
  1. `npm ls video.js` returns empty (dependency fully removed from package.json and lock file)
  2. No file in `src/` imports from `video.js` or references the old `VideoPlayer` component
  3. No `.video-js` CSS selectors remain in index.css or any stylesheet
  4. The app builds successfully with no TypeScript errors and all existing functionality (training modules, quizzes, forms) still works
**Plans:** 1 plan

Plans:
- [ ] 05-01-PLAN.md -- Delete old VideoPlayer, remove video.js CSS, uninstall video.js dependency

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation Setup | 1/1 | Complete | 2026-02-25 |
| 2. Component Migration and Core Playback | 2/2 | Complete | 2026-02-25 |
| 3. Player Polish and Mobile Hardening | 2/2 | Complete | 2026-02-25 |
| 4. ModuleDetailPage Integration | 1/1 | Complete | 2026-02-25 |
| 5. Cleanup and video.js Removal | 1/1 | Complete | 2026-02-25 |

---
*Roadmap created: 2026-02-25*
*Last updated: 2026-02-25*
