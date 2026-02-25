# Phase 3: Player Polish and Mobile Hardening - Research

**Researched:** 2026-02-25
**Status:** Complete

## Codebase Analysis

### Current VideoPlayer.tsx (src/components/video-player/VideoPlayer.tsx)
- 346 lines, fully functional HLS.js player from Phase 2
- Has: play/pause, seek, volume, quality, fullscreen, callbacks, loading spinner
- Missing: keyboard shortcuts, auto-hide controls, speed control, touch events, iOS playsInline
- `const showControls = true` -- needs to become stateful for auto-hide
- Error handler exists but has no retry limiting or error UI

### Prototype Reference (video-player/src/components/video-player/VideoPlayer.tsx)
- 358 lines, has keyboard shortcuts and auto-hide that were stripped in Phase 2
- Auto-hide: `handleMouseMove` (3s timeout), `handleMouseLeave` (1s timeout), `hideControlsTimeoutRef`
- Keyboard: `handleKeyPress` on window keydown -- Space, M, F, ArrowLeft, ArrowRight
- No focus guard in prototype (needs to be added)
- No speed control in prototype (new feature)
- No touch events in prototype (new feature)

### Input Elements in App (focus guard targets)
- `src/components/ModuleForm.tsx` -- dynamic form with input/textarea/select
- `src/components/IncidentReportForm.tsx` -- incident report form with inputs
- `src/components/ModuleQuiz.tsx` -- quiz with radio buttons and buttons
- `src/components/ui/input.tsx`, `textarea.tsx`, `select.tsx` -- shadcn primitives
- All rendered on the same page as VideoPlayer in ModuleDetailPage

### Existing Components to Reference
- `QualitySelector.tsx` -- dropdown pattern for SpeedSelector to follow
- `VolumeControl.tsx` -- slider with drag pattern for touch event reference
- `VideoTimeline.tsx` -- timeline with drag pattern for touch event reference

## Technical Findings

### Touch Events
- `onTouchStart`, `onTouchMove`, `onTouchEnd` are React synthetic events
- Position from `e.touches[0].clientX` (touchstart/touchmove) or `e.changedTouches[0].clientX` (touchend)
- Must call `e.preventDefault()` to prevent scroll during drag operations
- Note: `e.preventDefault()` on touchstart/touchmove requires `{ passive: false }` on native listeners, but React synthetic events are non-passive by default

### iOS Safari HLS
- Safari supports HLS natively via `<video>` element
- `video.canPlayType('application/vnd.apple.mpegurl')` returns "maybe" on Safari
- When using native Safari HLS, `Hls.isSupported()` returns false (no MSE)
- Quality selection is NOT available with native Safari HLS
- `playsInline` attribute required for inline playback on iOS (without it, iOS opens fullscreen player)

### Playback Rate
- `HTMLVideoElement.playbackRate` works with both HLS.js and native video
- Values: 0.5, 1.0, 1.25, 1.5, 2.0 are standard
- Setting playbackRate during HLS.js playback works without issues

### Error Recovery Strategy
- HLS.js emits `Hls.Events.ERROR` with `data.fatal` flag
- Network errors: `hls.startLoad()` to retry
- Media errors: `hls.recoverMediaError()` first, then `hls.swapAudioCodec()` + `hls.recoverMediaError()` on second attempt
- After max retries, destroy and show error UI with manual retry option

## Requirement Coverage

| Requirement | Feature | Plan Assignment |
|-------------|---------|-----------------|
| PLAY-08 | Keyboard shortcuts with focus guard | Plan 01 |
| PLAY-09 | Auto-hide controls | Plan 01 |
| PLAY-10 | Enhanced error recovery | Plan 01 |
| MUST-02 | Playback speed control | Plan 02 |
| MUST-04 | Touch events for mobile | Plan 02 |
| PLAY-12 | iOS Safari native HLS | Plan 02 |
| BUGP-03 | iOS Safari graceful UX | Plan 02 |

## Plan Structure

**Plan 01 (Wave 1):** Keyboard shortcuts, auto-hide controls, error recovery -- all modify VideoPlayer.tsx only
**Plan 02 (Wave 2):** Speed control (new component + VideoPlayer), touch events (VideoTimeline + VolumeControl + VideoPlayer), iOS Safari (VideoPlayer)

Plan 02 depends on Plan 01 because auto-hide controls must exist before touch events can interact with them.

## RESEARCH COMPLETE
