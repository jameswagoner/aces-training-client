# ACES Training Client — Video Player Migration

## What This Is

A construction safety training platform (React/TypeScript/Vite) that delivers training modules with video content, forms, and quizzes to field workers. The current video player uses video.js and needs to be replaced with a custom HLS.js-based player from the `video-player/` directory, which provides adaptive bitrate streaming, quality selection, and a modern UI.

## Core Value

Workers can reliably watch training videos with adaptive quality that works on any connection — replacing the generic video.js player with a purpose-built HLS streaming player that supports quality selection, mobile-optimized controls, and better integration with the existing UI.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ Training module listing and browsing — existing (`src/pages/TrainingPage.tsx`)
- ✓ Module detail view with video/form/quiz content switching — existing (`src/pages/ModuleDetailPage.tsx`)
- ✓ Video playback with video.js — existing (`src/components/VideoPlayer.tsx`)
- ✓ Multi-step quiz system with 80% pass threshold — existing (`src/components/ModuleQuiz.tsx`)
- ✓ Dynamic form rendering from FormDefinition — existing (`src/components/ModuleForm.tsx`)
- ✓ Incident report form — existing (`src/components/IncidentReportForm.tsx`)
- ✓ Dashboard with progress tracking and team ranking — existing (`src/pages/DashboardPage.tsx`)
- ✓ Responsive layout with desktop sidebar and mobile bottom nav — existing (`src/components/AppLayout.tsx`)
- ✓ Safety reference page — existing (`src/pages/SafetyPage.tsx`)
- ✓ User profile page — existing (`src/pages/ProfilePage.tsx`)
- ✓ Login page with magic link flow (mocked) — existing (`src/pages/LoginPage.tsx`)
- ✓ PWA support with manifest and service worker — existing (`public/manifest.json`)

### Active

<!-- Current scope. Building toward these. -->

- [ ] Replace video.js VideoPlayer with HLS.js-based player from `video-player/` directory
- [ ] Integrate quality selection UI (4K, 1080p, 720p, Auto) into training module player
- [ ] Integrate volume control with mute/unmute toggle
- [ ] Integrate video timeline/progress bar with seek and buffering indicator
- [ ] Support fullscreen mode toggle
- [ ] Maintain existing VideoPlayer callback API (onProgress, onPlay, onPause, onEnded) for ModuleDetailPage integration
- [ ] Remove video.js dependency from main app after migration
- [ ] Ensure HLS.js player works with existing mock video URLs and real HLS streams
- [ ] Mobile-optimized player controls that match existing app's design system

### Out of Scope

- Backend API integration — mock data layer stays as-is
- Authentication system changes — login flow stays mocked
- New page creation — only modifying existing video playback
- Quiz or form system changes — unrelated to video player swap
- video-player directory restructuring — use components as-is from that directory

## Context

The `video-player/` directory at the project root contains a standalone video player library built with React, TypeScript, and HLS.js. It has its own package.json (separate dependencies including hls.js, vitest, testing-library) and a complete component set:

- `VideoPlayer.tsx` — Main player component with HLS initialization, play/pause, fullscreen, buffering
- `QualitySelector.tsx` — Quality selection dropdown for adaptive bitrate streams
- `VolumeControl.tsx` — Volume slider with mute toggle
- `VideoTimeline.tsx` — Progress bar with seek and buffer visualization
- `index.ts` — Exports all public components

The current `src/components/VideoPlayer.tsx` uses video.js which:
- Only supports MP4 format (`type: 'video/mp4'`)
- Has no HLS adaptive streaming support
- Uses imperative DOM manipulation (creates `video-js` element)
- Provides basic callbacks (onProgress, onPlay, onPause, onEnded)

The new HLS.js player:
- Supports HLS adaptive bitrate streaming
- Has quality selection (Auto, 720p, 1080p, 4K)
- Uses React refs and hooks pattern (no imperative DOM)
- Includes buffering progress visualization
- Has mobile-optimized controls with auto-hide

`ModuleDetailPage.tsx` is the primary consumer — it renders the VideoPlayer and tracks video progress to unlock quizzes after completion.

## Constraints

- **Dependency**: HLS.js must be added to the main app's package.json (currently only in video-player/)
- **Compatibility**: The new player must maintain the same callback API surface used by ModuleDetailPage
- **Styling**: Player must use the existing Tailwind/shadcn design tokens (colors, spacing, radii)
- **Mobile**: Player UI must work with the existing responsive layout (mobile bottom nav, desktop sidebar)
- **video.js removal**: video.js and its CSS import must be fully removed after migration

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Copy components from video-player/ into src/components/ rather than importing from sibling directory | Keeps main app self-contained, avoids cross-package import complexity | Phase 2 |
| Use HLS.js directly instead of video.js HLS plugin | video-player/ already has working HLS.js integration with quality selection; cleaner, smaller bundle | Phase 2 |
| Maintain existing callback prop API | ModuleDetailPage depends on onProgress/onPlay/onPause/onEnded callbacks for module completion tracking | Phase 2 |
| hls.js@^1.6.15 version locked to match prototype | Ensures consistency between prototype and main app; TypeScript types bundled in package | Phase 1 |
| Player CSS tokens in existing :root block | Single source of truth; follows existing hsl(var(--name)) pattern | Phase 1 |
| CSS-only spinner instead of Loader2 icon | Avoids extra import; animate-spin + border technique is lightweight | Phase 2 |
| isBuffering starts true for initial load | Provides loading feedback from first render before HLS manifest parses | Phase 2 |
| backBufferLength: 30 for memory safety | Prevents mobile devices from accumulating unbounded back-buffer during long sessions | Phase 2 |
| Remove src from video element when HLS.js manages source | Prevents double-source race condition between native and HLS.js playback | Phase 2 |

| Focus guard for keyboard shortcuts | Checks activeElement tagName (INPUT/TEXTAREA/SELECT) and contentEditable to prevent shortcuts in forms | Phase 3 |
| retryKey state pattern for HLS re-init | Incrementing state triggers useEffect cleanup+re-run, ensuring all event handlers re-attach | Phase 3 |
| Touch events mirror mouse handlers | onTouchStart/Move/End use e.touches[0].clientX matching mouse clientX pattern | Phase 3 |
| playsInline for iOS | Required attribute for inline video playback on iOS devices | Phase 3 |

---
*Last updated: 2026-02-25 after Phase 3*
