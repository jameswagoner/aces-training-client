# Requirements: ACES Training Client — Video Player Migration

**Defined:** 2026-02-25
**Core Value:** Workers can reliably watch training videos with adaptive quality on any connection

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Foundation

- [ ] **FOUN-01**: HLS.js dependency installed in main app package.json
- [ ] **FOUN-02**: Video player CSS tokens (--player-* variables) merged into main app's index.css
- [ ] **FOUN-03**: Tailwind player color entries added to tailwind.config.ts

### Component Migration

- [ ] **COMP-01**: VideoPlayer component copied from video-player/ into src/components/video-player/
- [ ] **COMP-02**: VideoTimeline component copied and integrated
- [ ] **COMP-03**: VolumeControl component copied and integrated
- [ ] **COMP-04**: QualitySelector component copied and integrated
- [ ] **COMP-05**: Components adapted to use main app's existing @/lib/utils cn() function

### Player Features (Table Stakes)

- [ ] **PLAY-01**: User can play and pause video via button and click-on-video
- [ ] **PLAY-02**: User can seek/scrub through video timeline with drag support
- [ ] **PLAY-03**: User can control volume with slider and mute/unmute toggle
- [ ] **PLAY-04**: User can toggle fullscreen mode
- [ ] **PLAY-05**: User sees buffering indicator showing load progress in timeline
- [ ] **PLAY-06**: User gets adaptive bitrate streaming that auto-adjusts to connection quality
- [ ] **PLAY-07**: User can manually select video quality (Auto, 720p, 1080p, 4K)
- [ ] **PLAY-08**: User can use keyboard shortcuts (Space=play/pause, M=mute, F=fullscreen, arrows=seek)
- [ ] **PLAY-09**: Player controls auto-hide during playback and reappear on interaction
- [ ] **PLAY-10**: Player recovers from network errors and media errors automatically
- [ ] **PLAY-11**: Non-HLS content (MP4) falls back to native video element
- [ ] **PLAY-12**: iOS Safari uses native HLS playback when MediaSource Extensions unavailable

### Must-Build Features (Gaps in Prototype)

- [ ] **MUST-01**: Video player exposes callback props: onProgress, onPlay, onPause, onEnded
- [ ] **MUST-02**: User can control playback speed (0.5x, 1x, 1.25x, 1.5x, 2x)
- [ ] **MUST-03**: User sees loading spinner during initial HLS manifest parse and rebuffering
- [ ] **MUST-04**: Player supports touch events for mobile control interaction (not just mouse)

### Integration

- [ ] **INTG-01**: ModuleDetailPage uses new HLS player with existing completion tracking flow
- [ ] **INTG-02**: Video progress callbacks correctly trigger quiz unlocking after video completion
- [ ] **INTG-03**: Player matches existing app design system (colors, spacing, border-radius)
- [ ] **INTG-04**: Player works within AppLayout responsive layout (desktop sidebar + mobile nav)

### Bug Prevention (From Pitfalls Research)

- [ ] **BUGP-01**: HLS.js backBufferLength set to finite value (30s) to prevent memory leaks on mobile
- [ ] **BUGP-02**: Double-source race condition fixed (remove src attribute when using HLS.js)
- [ ] **BUGP-03**: iOS Safari fallback provides graceful UX when quality selection unavailable

### Cleanup

- [ ] **CLEN-01**: video.js dependency removed from package.json
- [ ] **CLEN-02**: Old src/components/VideoPlayer.tsx removed
- [ ] **CLEN-03**: video.js CSS (~170 lines of .video-js selectors) removed from index.css
- [ ] **CLEN-04**: video.js type imports removed from any remaining files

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
| FOUN-01 | TBD | Pending |
| FOUN-02 | TBD | Pending |
| FOUN-03 | TBD | Pending |
| COMP-01 | TBD | Pending |
| COMP-02 | TBD | Pending |
| COMP-03 | TBD | Pending |
| COMP-04 | TBD | Pending |
| COMP-05 | TBD | Pending |
| PLAY-01 | TBD | Pending |
| PLAY-02 | TBD | Pending |
| PLAY-03 | TBD | Pending |
| PLAY-04 | TBD | Pending |
| PLAY-05 | TBD | Pending |
| PLAY-06 | TBD | Pending |
| PLAY-07 | TBD | Pending |
| PLAY-08 | TBD | Pending |
| PLAY-09 | TBD | Pending |
| PLAY-10 | TBD | Pending |
| PLAY-11 | TBD | Pending |
| PLAY-12 | TBD | Pending |
| MUST-01 | TBD | Pending |
| MUST-02 | TBD | Pending |
| MUST-03 | TBD | Pending |
| MUST-04 | TBD | Pending |
| INTG-01 | TBD | Pending |
| INTG-02 | TBD | Pending |
| INTG-03 | TBD | Pending |
| INTG-04 | TBD | Pending |
| BUGP-01 | TBD | Pending |
| BUGP-02 | TBD | Pending |
| BUGP-03 | TBD | Pending |
| CLEN-01 | TBD | Pending |
| CLEN-02 | TBD | Pending |
| CLEN-03 | TBD | Pending |
| CLEN-04 | TBD | Pending |

**Coverage:**
- v1 requirements: 35 total
- Mapped to phases: 0
- Unmapped: 35 ⚠️

---
*Requirements defined: 2026-02-25*
*Last updated: 2026-02-25 after initial definition*
