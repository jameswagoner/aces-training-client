# Phase 3: Player Polish and Mobile Hardening - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Add keyboard shortcuts, auto-hide controls, enhanced error recovery, playback speed control, touch event support for mobile, and iOS Safari graceful fallback to the VideoPlayer component at src/components/video-player/VideoPlayer.tsx.

This phase does NOT wire the player into ModuleDetailPage (that is Phase 4). This phase does NOT remove video.js (that is Phase 5).

</domain>

<decisions>
## Implementation Decisions

### Keyboard shortcuts with focus guard
- Add Space (play/pause), M (mute), F (fullscreen), ArrowLeft (-10s), ArrowRight (+10s)
- Shortcuts must NOT fire when a quiz form, text input, textarea, select, or any other focusable input element has focus
- Check `document.activeElement` tagName against ['INPUT', 'TEXTAREA', 'SELECT'] and also check `contentEditable`
- Attach listener to the container div, not window, to scope shortcuts to when the player area is interacted with
- Use `e.preventDefault()` on Space to prevent page scroll

### Auto-hide controls
- Prototype has the exact logic: 3s timeout on mouse move, 1s on mouse leave during playback
- Controls always visible when paused
- Use `hideControlsTimeoutRef` ref for timeout management
- Add `onMouseMove` and `onMouseLeave` to container div
- Large center play button visibility tied to `!isPlaying && !isBuffering` (already done in Phase 2)
- Cursor should hide when controls hide (`cursor-none` class)

### Enhanced error recovery
- The basic error handler from the prototype is already in place (network -> startLoad, media -> recoverMediaError)
- Enhancement: Add retry count tracking (max 3 retries for network, 2 for media)
- On exhausting retries, show an error overlay with a "Retry" button instead of silently failing
- Add `isError` and `errorMessage` state
- HLS.js `destroy()` on unrecoverable errors, then allow manual retry via button

### Playback speed control
- Speeds: 0.5x, 1x, 1.25x, 1.5x, 2x
- Default: 1x
- Use `videoRef.current.playbackRate = rate` -- works with both HLS.js and native video
- Add SpeedSelector component similar to QualitySelector (dropdown UI)
- Place in right controls area between QualitySelector and fullscreen button

### Touch event support
- VideoTimeline: Add touch equivalents (onTouchStart, onTouchMove, onTouchEnd) mirroring mouse handlers
- VolumeControl: Add touch equivalents for the volume slider drag
- Player container: onTouchStart shows controls (same as onMouseMove)
- Use `e.touches[0].clientX` to get position from touch events
- Prevent default on touch events to avoid scroll interference during scrubbing

### iOS Safari fallback
- Already handled in Phase 2: `video.canPlayType('application/vnd.apple.mpegurl')` sets native src
- Enhancement: When on Safari native HLS, hide the QualitySelector since quality selection is not available
- Detect via: `hlsRef.current === null && qualities.length <= 1`
- No code changes needed for basic playback -- Safari handles HLS natively
- Add `playsInline` attribute to video element for iOS inline playback

### Claude's Discretion
- Exact SpeedSelector component styling (follow QualitySelector pattern)
- Whether to extract keyboard shortcut logic into a custom hook
- Touch event debouncing strategy
- Error overlay exact styling

</decisions>

<specifics>
## Specific Ideas

- The prototype at video-player/src/components/video-player/VideoPlayer.tsx has auto-hide (lines 187-207) and keyboard (lines 223-241) logic to reference
- ModuleDetailPage has quiz forms (ModuleQuiz, ModuleForm) that use input/select/textarea elements -- keyboard shortcuts MUST NOT fire when these have focus
- The `player-control-btn` class from Phase 1 CSS is already used for buttons
- SpeedSelector should follow QualitySelector's dropdown pattern for consistency

</specifics>

<deferred>
## Deferred Ideas

None -- all Phase 3 features are scoped in the roadmap requirements.

</deferred>

---

*Phase: 03*
*Context gathered: 2026-02-25*
