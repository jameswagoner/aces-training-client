# Phase 4: ModuleDetailPage Integration - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire the new HLS.js player into ModuleDetailPage by swapping the import path from the old video.js VideoPlayer to the new video-player/ component. Verify completion tracking still works. Verify responsive layout.

This phase does NOT remove video.js or the old component (that is Phase 5).

</domain>

<decisions>
## Implementation Decisions

### Import path swap
- Change line 19 in ModuleDetailPage.tsx from:
  `import { VideoPlayer } from '@/components/VideoPlayer';`
  to:
  `import { VideoPlayer } from '@/components/video-player';`
- No other code changes needed -- the callback API is identical

### Design system verification
- The new player uses `bg-player-bg` (dark background) and `rounded-xl` by default
- The player is wrapped in a `Card variant="elevated"` with `overflow-hidden`
- The `rounded-xl` on the player should be compatible with the Card's `overflow-hidden`
- If there's a visual mismatch, the `className` prop can pass overrides

### Responsive layout
- The player is in a 3-column grid on desktop (`lg:col-span-3`)
- The player uses `aspect-video` which maintains 16:9 ratio at any width
- No overflow issues expected -- the player container is `w-full` with `overflow-hidden`

### Claude's Discretion
- Whether to adjust any styling on the Card wrapper to better match
- Whether to add a title prop from the module data

</decisions>

<deferred>
## Deferred Ideas

None.

</deferred>

---

*Phase: 04*
*Context gathered: 2026-02-25*
