# Phase 2: Component Migration and Core Playback - Research

**Researched:** 2026-02-25
**Status:** Complete

## Codebase Analysis

### Prototype Components (video-player/src/components/video-player/)

**VideoPlayer.tsx** (358 lines)
- Props: `src`, `poster`, `title`, `className` -- MISSING callback props (onProgress, onPlay, onPause, onEnded)
- HLS initialization: Uses `Hls.isSupported()` check, `enableWorker: true`, `lowLatencyMode: true`
- Quality: Extracts levels from `MANIFEST_PARSED` event, stores as `['Auto', '720p', '1080p', ...]`
- Quality switching: `hls.currentLevel = -1` for Auto, `findIndex` by height for manual
- Fallback: Checks `.m3u8` extension for HLS, otherwise uses native `video.src`
- Safari: `video.canPlayType('application/vnd.apple.mpegurl')` fallback
- Error handling: Network -> `startLoad()`, Media -> `recoverMediaError()`, Other -> `destroy()`
- Auto-hide controls: 3s timeout on mouse move, 1s on mouse leave (Phase 3 feature, but logic exists)
- Keyboard shortcuts: Space, M, F, ArrowLeft/Right (Phase 3 feature, but logic exists)
- Fullscreen: Uses Fullscreen API on container div
- Imports: `lucide-react` icons (Play, Pause, Maximize, Minimize), `hls.js`, `@/lib/utils`
- **Bug (BUGP-02):** Sets `video.src = src` on the video element even when using HLS.js -- this creates a double-source race condition. The `<video src={src}>` in JSX must be removed when HLS.js attaches.

**VideoTimeline.tsx** (120 lines)
- Props: `currentTime`, `duration`, `buffered`, `onSeek`
- Features: Mouse drag seeking, hover time tooltip, buffer progress visualization, animated thumb
- Drag state management: `isDragging`, `hoverTime`, `hoverPosition`
- Styling: Uses custom CSS classes (`bg-white/20`, `bg-primary`), NOT the `player-slider-*` classes from Phase 1
- Note: Does NOT use `player-slider-track`, `player-slider-buffer`, etc. -- these should be adopted during migration

**VolumeControl.tsx** (104 lines)
- Props: `volume`, `isMuted`, `onVolumeChange`, `onMuteToggle`
- Features: Expandable slider on hover, drag volume adjustment, smart icon switching (Volume2/VolumeX/Volume1)
- Styling: Inline volume slider, expands from 0 to 80px width on hover
- Imports: `lucide-react` icons (Volume2, VolumeX, Volume1)

**QualitySelector.tsx** (76 lines)
- Props: `quality`, `qualities`, `onQualityChange`
- Features: Dropdown menu with click-outside-to-close, gear icon with rotation animation
- Styling: Bottom-anchored dropdown, black/95 backdrop, checkmark on active quality
- Imports: `lucide-react` icons (Settings, Check)

**index.ts** (4 lines)
- Re-exports all 4 components

### Current VideoPlayer in Main App (src/components/VideoPlayer.tsx)

- Props: `src`, `poster`, `onProgress`, `onPlay`, `onPause`, `onEnded`, `className`
- Uses: `video.js` library with imperative DOM (creates `video-js` element)
- onProgress: Fires with percentage `(currentTime / duration) * 100`
- Cleanup: `player.dispose()` on unmount
- Import: `import { VideoPlayer } from '@/components/VideoPlayer'`

### Consumer: ModuleDetailPage.tsx

- Import path: `@/components/VideoPlayer`
- Usage:
  ```tsx
  <VideoPlayer
    src={module.videoUrl}
    onProgress={(percent) => setVideoProgress(percent)}
    onPlay={() => setIsPlaying(true)}
    onPause={() => setIsPlaying(false)}
    onEnded={() => {
      setIsPlaying(false);
      setContentCompleted(true);
      toast.success('Video completed!');
    }}
  />
  ```
- Critical: `onEnded` triggers `setContentCompleted(true)` which unlocks the quiz

### Shared Utilities

- `cn()` from `@/lib/utils` -- identical implementation in both main app and video-player (clsx + tailwind-merge)
- `lucide-react` -- already in main app's dependencies
- `hls.js` -- installed in Phase 1

## Migration Gaps

### 1. Missing Callback Props (MUST-01, critical)
The prototype VideoPlayer has NO callback props. Must add:
- `onProgress?: (percent: number) => void` -- fire on timeupdate: `(currentTime / duration) * 100`
- `onPlay?: () => void` -- fire on play event
- `onPause?: () => void` -- fire on pause event
- `onEnded?: () => void` -- fire on ended event

### 2. Double-Source Bug (BUGP-02, critical)
Prototype has `<video ref={videoRef} src={src}>` which creates a double source when HLS.js also calls `hls.attachMedia(video)`. Fix: Remove `src` attribute from `<video>` element when using HLS.js. Only set `video.src` for non-HLS fallback.

### 3. Missing backBufferLength (BUGP-01, critical)
Prototype uses `{ enableWorker: true, lowLatencyMode: true }` but does NOT set `backBufferLength`. Must add `backBufferLength: 30` to prevent mobile memory leaks.

### 4. Loading/Buffering Spinner (MUST-03)
Prototype has NO loading spinner. Must add:
- Listen for `waiting` event on video element -> show spinner
- Listen for `playing`/`canplay` event -> hide spinner
- Show during initial HLS manifest parse (before first frame)
- Overlay spinner centered on video

### 5. Player Slider CSS Classes
Prototype uses inline Tailwind classes for timeline and volume sliders, NOT the `player-slider-*` utility classes established in Phase 1. During migration, consider adopting these classes for consistency, but it's not strictly required -- Claude's discretion.

### 6. Phase 3 Features to STRIP
The prototype includes features that belong in Phase 3:
- Keyboard shortcuts (handleKeyPress effect) -- REMOVE for Phase 2
- Auto-hide controls (handleMouseMove/handleMouseLeave with timeout) -- REMOVE for Phase 2
- Error recovery (HLS.Events.ERROR handler) -- KEEP basic version, full recovery in Phase 3

## Technical Findings

### Import Path Strategy
- Prototype components import from `@/lib/utils` -- same path alias works in main app
- Prototype components import `lucide-react` icons -- already available in main app
- No other external dependencies beyond hls.js

### File Placement
- Target: `src/components/video-player/` (new directory)
- Index file: `src/components/video-player/index.ts` (re-exports)
- Old player stays at: `src/components/VideoPlayer.tsx` (until Phase 4)

### Requirement Coverage Mapping

| Requirement | Source | Migration Action |
|-------------|--------|-----------------|
| COMP-01 | Copy VideoPlayer.tsx | Copy + modify |
| COMP-02 | Copy VideoTimeline.tsx | Copy as-is |
| COMP-03 | Copy VolumeControl.tsx | Copy as-is |
| COMP-04 | Copy QualitySelector.tsx | Copy as-is |
| COMP-05 | Use main app cn() | Already compatible |
| PLAY-01 | Existing in prototype | Works after copy |
| PLAY-02 | Existing in prototype | Works after copy |
| PLAY-03 | Existing in prototype | Works after copy |
| PLAY-04 | Existing in prototype | Works after copy |
| PLAY-05 | Existing in prototype | Works after copy |
| PLAY-06 | Existing in prototype | Works after copy |
| PLAY-07 | Existing in prototype | Works after copy |
| PLAY-11 | Existing in prototype | Works after copy |
| MUST-01 | MISSING | Must add callback props |
| MUST-03 | MISSING | Must add loading spinner |
| BUGP-01 | MISSING | Must add backBufferLength |
| BUGP-02 | BUG | Must fix double-source |

## RESEARCH COMPLETE
