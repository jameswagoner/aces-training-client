# Phase 2: Component Migration and Core Playback - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Copy all video player components (VideoPlayer, VideoTimeline, VolumeControl, QualitySelector) from video-player/src/components/video-player/ into src/components/video-player/. Adapt them to integrate with the main app: add callback props (onProgress, onPlay, onPause, onEnded), wire HLS.js initialization with proper config, deliver working playback with quality selection, volume/timeline controls, buffering indicator, and native fallback for non-HLS content.

This phase does NOT include keyboard shortcuts, auto-hide controls, error recovery, playback speed, touch events, or iOS Safari fallback (those are Phase 3). This phase does NOT wire the player into ModuleDetailPage (that is Phase 4).

</domain>

<decisions>
## Implementation Decisions

### Component copy strategy
- Copy all 4 components (VideoPlayer.tsx, VideoTimeline.tsx, VolumeControl.tsx, QualitySelector.tsx) plus index.ts into src/components/video-player/
- Adapt imports to use the main app's @/lib/utils cn() function (already the same pattern)
- Do NOT import from video-player/ directory -- components must be fully self-contained in src/
- Keep component structure and naming identical to prototype for consistency

### Callback API adapter
- The new VideoPlayer must expose the exact same prop interface as the existing video.js VideoPlayer: onProgress, onPlay, onPause, onEnded, src, poster, className
- onProgress receives a percentage (0-100) calculated as (currentTime / duration) * 100 -- matching existing behavior
- Add the callback props directly to the VideoPlayer component (not a wrapper) since it's simpler and the prototype already uses React hooks patterns
- The old VideoPlayer.tsx in src/components/ stays in place during this phase -- both files coexist until Phase 4 integration

### HLS.js configuration
- Use enableWorker: true for off-main-thread demuxing
- Set backBufferLength: 30 to prevent memory leaks on mobile (BUGP-01 requirement)
- Remove src attribute from video element when using HLS.js to prevent double-source race condition (BUGP-02 requirement)
- lowLatencyMode: true for faster startup

### Non-HLS fallback
- Detect HLS content by checking if src contains '.m3u8'
- For non-HLS content (MP4), use native video element directly -- no HLS.js involvement
- Same callback API works regardless of source type

### Buffering indicator
- Show loading spinner during initial HLS manifest parse
- Show loading spinner during rebuffering events
- Use the video element's 'waiting' and 'playing' events to detect buffering state
- Spinner overlays the video center, similar to the prototype's approach

### Quality selection
- Display quality options from HLS.js levels (Auto + available resolutions like 720p, 1080p, 4K)
- Auto mode is the default -- HLS.js adaptive bitrate handles quality switching
- Manual quality selection locks to chosen level until user selects Auto again
- Quality switch should not interrupt playback (HLS.js handles this natively)

### Claude's Discretion
- Exact loading spinner animation style (use existing animate-pulse-glow or similar from the design system)
- Internal state management approach within the component
- Exact timing for buffered range calculation updates
- Whether to use a custom hook for HLS initialization or keep inline

</decisions>

<specifics>
## Specific Ideas

- The prototype at video-player/src/components/video-player/ is the reference implementation -- follow its patterns closely
- The existing src/components/VideoPlayer.tsx shows the exact callback API surface that ModuleDetailPage depends on
- Player CSS tokens were established in Phase 1 -- use them (bg-player-controls, player-gradient-overlay, etc.)
- The cn() utility from @/lib/utils is already the same pattern used in both the main app and the prototype

</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope. Phase 3 features (keyboard shortcuts, auto-hide, error recovery, speed control, touch, iOS fallback) are clearly separated in the roadmap.

</deferred>

---

*Phase: 02*
*Context gathered: 2026-02-25*
