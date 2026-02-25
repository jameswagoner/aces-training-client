# Requirements: ACES Training Client -- Video Player Migration

**Defined:** 2026-02-25
**Core Value:** Workers can reliably watch training videos with adaptive quality on any connection

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Foundation

- [x] **FOUN-01**: HLS.js dependency installed in main app package.json
- [x] **FOUN-02**: Video player CSS tokens (--player-* variables) merged into main app's index.css
- [x] **FOUN-03**: Tailwind player color entries added to tailwind.config.ts

### Component Migration

- [x] **COMP-01**: VideoPlayer component copied from video-player/ into src/components/video-player/
- [x] **COMP-02**: VideoTimeline component copied and integrated
- [x] **COMP-03**: VolumeControl component copied and integrated
- [x] **COMP-04**: QualitySelector component copied and integrated
- [x] **COMP-05**: Components adapted to use main app's existing @/lib/utils cn() function

### Player Features (Table Stakes)

- [x] **PLAY-01**: User can play and pause video via button and click-on-video
- [x] **PLAY-02**: User can seek/scrub through video timeline with drag support
- [x] **PLAY-03**: User can control volume with slider and mute/unmute toggle
- [x] **PLAY-04**: User can toggle fullscreen mode
- [x] **PLAY-05**: User sees buffering indicator showing load progress in timeline
- [x] **PLAY-06**: User gets adaptive bitrate streaming that auto-adjusts to connection quality
- [x] **PLAY-07**: User can manually select video quality (Auto, 720p, 1080p, 4K)
- [x] **PLAY-08**: User can use keyboard shortcuts (Space=play/pause, M=mute, F=fullscreen, arrows=seek)
- [x] **PLAY-09**: Player controls auto-hide during playback and reappear on interaction
- [x] **PLAY-10**: Player recovers from network errors and media errors automatically
- [x] **PLAY-11**: Non-HLS content (MP4) falls back to native video element
- [x] **PLAY-12**: iOS Safari uses native HLS playback when MediaSource Extensions unavailable

### Must-Build Features (Gaps in Prototype)

- [x] **MUST-01**: Video player exposes callback props: onProgress, onPlay, onPause, onEnded
- [x] **MUST-02**: User can control playback speed (0.5x, 1x, 1.25x, 1.5x, 2x)
- [x] **MUST-03**: User sees loading spinner during initial HLS manifest parse and rebuffering
- [x] **MUST-04**: Player supports touch events for mobile control interaction (not just mouse)

### Integration

- [x] **INTG-01**: ModuleDetailPage uses new HLS player with existing completion tracking flow
- [x] **INTG-02**: Video progress callbacks correctly trigger quiz unlocking after video completion
- [x] **INTG-03**: Player matches existing app design system (colors, spacing, border-radius)
- [x] **INTG-04**: Player works within AppLayout responsive layout (desktop sidebar + mobile nav)

### Bug Prevention (From Pitfalls Research)

- [x] **BUGP-01**: HLS.js backBufferLength set to finite value (30s) to prevent memory leaks on mobile
- [x] **BUGP-02**: Double-source race condition fixed (remove src attribute when using HLS.js)
- [x] **BUGP-03**: iOS Safari fallback provides graceful UX when quality selection unavailable

### Cleanup

- [x] **CLEN-01**: video.js dependency removed from package.json
- [x] **CLEN-02**: Old src/components/VideoPlayer.tsx removed
- [x] **CLEN-03**: video.js CSS (~170 lines of .video-js selectors) removed from index.css
- [x] **CLEN-04**: video.js type imports removed from any remaining files

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Compliance & Accessibility

- **CMPL-01**: Resume playback where user left off (persist currentTime per video)
- **CMPL-02**: Closed captions / subtitles support (WebVTT tracks)
- **CMPL-03**: Prevent seek-ahead on first watch for OSHA compliance
- **CMPL-04**: Auto-pause when user switches tab/app

### Enhanced Mobile

- **MOBL-01**: Touch gesture controls (swipe to seek, double-tap to skip)
- **MOBL-02**: Picture-in-Picture support

### Analytics & Persistence

- **ANLY-01**: Playback analytics / heatmap for content improvement
- **ANLY-02**: Cross-device progress persistence (requires backend)
- **ANLY-03**: Offline playback via Service Worker caching

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| DRM / content encryption | Zero piracy risk for safety training; massive complexity |
| Live streaming | Different product/infrastructure; HLS player is for on-demand |
| Social features (comments, reactions) | Liability risk; discussion belongs in separate forum |
| Video editing / annotation | Turns player into editor; belongs in content authoring |
| Chromecast / AirPlay | Use browser tab casting; not worth custom implementation |
| Playback speed > 2x | Defeats safety training purpose; OSHA compliance risk |
| Custom theming engine | Tailwind/shadcn design system provides enough consistency |
| Offline playback | Conflicts with ABR; complex Service Worker caching; defer to v2+ |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUN-01 | Phase 1 | Complete |
| FOUN-02 | Phase 1 | Complete |
| FOUN-03 | Phase 1 | Complete |
| COMP-01 | Phase 2 | Complete |
| COMP-02 | Phase 2 | Complete |
| COMP-03 | Phase 2 | Complete |
| COMP-04 | Phase 2 | Complete |
| COMP-05 | Phase 2 | Complete |
| PLAY-01 | Phase 2 | Complete |
| PLAY-02 | Phase 2 | Complete |
| PLAY-03 | Phase 2 | Complete |
| PLAY-04 | Phase 2 | Complete |
| PLAY-05 | Phase 2 | Complete |
| PLAY-06 | Phase 2 | Complete |
| PLAY-07 | Phase 2 | Complete |
| PLAY-08 | Phase 3 | Complete |
| PLAY-09 | Phase 3 | Complete |
| PLAY-10 | Phase 3 | Complete |
| PLAY-11 | Phase 2 | Complete |
| PLAY-12 | Phase 3 | Complete |
| MUST-01 | Phase 2 | Complete |
| MUST-02 | Phase 3 | Complete |
| MUST-03 | Phase 2 | Complete |
| MUST-04 | Phase 3 | Complete |
| INTG-01 | Phase 4 | Complete |
| INTG-02 | Phase 4 | Complete |
| INTG-03 | Phase 4 | Complete |
| INTG-04 | Phase 4 | Complete |
| BUGP-01 | Phase 2 | Complete |
| BUGP-02 | Phase 2 | Complete |
| BUGP-03 | Phase 3 | Complete |
| CLEN-01 | Phase 5 | Complete |
| CLEN-02 | Phase 5 | Complete |
| CLEN-03 | Phase 5 | Complete |
| CLEN-04 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 35 total
- Mapped to phases: 35
- Unmapped: 0

---
*Requirements defined: 2026-02-25*
*Last updated: 2026-02-25 after roadmap creation*
