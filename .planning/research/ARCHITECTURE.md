# Architecture Research

**Domain:** HLS.js video player integration into React SPA (video.js to HLS.js migration)
**Researched:** 2026-02-25
**Confidence:** HIGH

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Page Layer                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐    │
│  │ ModuleDetailPage │  │  TrainingPage    │  │  Other Pages   │    │
│  │ (video consumer) │  │  (module list)   │  │  (no video)    │    │
│  └────────┬─────────┘  └──────────────────┘  └────────────────┘    │
│           │                                                         │
├───────────┴─────────────────────────────────────────────────────────┤
│                      Component Layer                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                   HlsVideoPlayer (adapter)                  │    │
│  │   Props: src, poster, className,                            │    │
│  │          onProgress, onPlay, onPause, onEnded               │    │
│  │                                                             │    │
│  │   ┌────────────────────────────────────────────────────┐    │    │
│  │   │            VideoPlayer (from video-player/)        │    │    │
│  │   │                                                    │    │    │
│  │   │  ┌──────────────┐ ┌──────────────┐ ┌───────────┐  │    │    │
│  │   │  │VideoTimeline │ │VolumeControl │ │ Quality   │  │    │    │
│  │   │  │              │ │              │ │ Selector  │  │    │    │
│  │   │  └──────────────┘ └──────────────┘ └───────────┘  │    │    │
│  │   └────────────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  ModuleQuiz  │  │  ModuleForm  │  │  AppLayout   │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│                       Data Layer                                    │
│  ┌──────────────────────┐  ┌──────────────────────┐                │
│  │  mockData.ts         │  │  types/training.ts   │                │
│  │  (TrainingModule[])  │  │  (type definitions)  │                │
│  └──────────────────────┘  └──────────────────────┘                │
├─────────────────────────────────────────────────────────────────────┤
│                    External Libraries                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │  HLS.js  │  │  React   │  │ Tailwind │  │  lucide-react    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `ModuleDetailPage` | Page-level orchestration: renders video player, tracks progress, gates quiz access based on video completion | `HlsVideoPlayer`, `ModuleQuiz`, `AppLayout`, `mockData` |
| `HlsVideoPlayer` (new adapter) | Bridges the existing callback-based API (`onProgress`, `onPlay`, `onPause`, `onEnded`) to the internal `VideoPlayer` component; handles the `.m3u8` vs `.mp4` source decision | `VideoPlayer` (internal), `ModuleDetailPage` (via props) |
| `VideoPlayer` (from video-player/) | Manages HLS.js instance lifecycle, play/pause state, fullscreen, control visibility, keyboard shortcuts | `VideoTimeline`, `VolumeControl`, `QualitySelector`, HLS.js library, `<video>` element |
| `VideoTimeline` | Renders seek bar with buffered progress, handles drag-to-seek | `VideoPlayer` (via props) |
| `VolumeControl` | Volume slider with mute toggle, hover-expand interaction | `VideoPlayer` (via props) |
| `QualitySelector` | Dropdown for ABR quality level selection (Auto, 720p, 1080p, etc.) | `VideoPlayer` (via props) |

## Recommended Project Structure

After migration, the video player components live under `src/components/video-player/`:

```
src/
├── components/
│   ├── video-player/           # Copied from video-player/src/components/video-player/
│   │   ├── VideoPlayer.tsx     # Core HLS.js player (internal, not directly consumed by pages)
│   │   ├── VideoTimeline.tsx   # Seek bar sub-component
│   │   ├── VolumeControl.tsx   # Volume sub-component
│   │   ├── QualitySelector.tsx # Quality selector sub-component
│   │   └── index.ts            # Barrel exports
│   ├── HlsVideoPlayer.tsx     # NEW: Adapter component (public API for pages)
│   ├── VideoPlayer.tsx         # OLD: Remove after migration
│   ├── AppLayout.tsx
│   ├── ModuleQuiz.tsx
│   ├── ModuleForm.tsx
│   └── ui/                    # shadcn/ui primitives
├── pages/
│   ├── ModuleDetailPage.tsx   # Updated import: HlsVideoPlayer
│   └── ...
├── hooks/
│   └── use-mobile.tsx
├── data/
│   └── mockData.ts
├── types/
│   └── training.ts
└── lib/
    └── utils.ts               # cn() utility (identical in both projects)
```

### Structure Rationale

- **`src/components/video-player/`:** Copy the four component files from `video-player/src/components/video-player/` directly into the main app. This keeps them as a cohesive unit with clear internal boundaries. They already use the same `@/lib/utils` `cn()` function and `lucide-react` icons that the main app has.
- **`src/components/HlsVideoPlayer.tsx`:** A thin adapter that wraps the internal `VideoPlayer` and adds the callback props (`onProgress`, `onPlay`, `onPause`, `onEnded`) that `ModuleDetailPage` requires. This is the only component pages import -- they never reach into `video-player/` directly.
- **Delete `src/components/VideoPlayer.tsx`** (the old video.js one) only after the adapter is verified working.

## Architectural Patterns

### Pattern 1: Adapter Component for API Compatibility

**What:** A thin `HlsVideoPlayer` component that wraps the internal `VideoPlayer` from `video-player/` and translates its internal events into the callback props that `ModuleDetailPage` already expects.

**When to use:** The existing video.js `VideoPlayer` exposes `onProgress(percent)`, `onPlay()`, `onPause()`, `onEnded()`. The new `VideoPlayer` from `video-player/` manages all this state internally but does not expose these callbacks. The adapter bridges this gap without modifying either side's core logic.

**Trade-offs:** Adds one thin component layer. Worth it because: (a) `ModuleDetailPage` doesn't need to change its state management logic, (b) the internal `VideoPlayer` stays self-contained and testable, (c) video.js removal becomes a single-file delete rather than a page-level refactor.

**Example:**
```typescript
// src/components/HlsVideoPlayer.tsx
import { useRef, useEffect, useCallback } from 'react';
import { VideoPlayer } from '@/components/video-player';
import { cn } from '@/lib/utils';

interface HlsVideoPlayerProps {
  src?: string;
  poster?: string;
  onProgress?: (percent: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  className?: string;
}

export function HlsVideoPlayer({
  src,
  poster,
  onProgress,
  onPlay,
  onPause,
  onEnded,
  className,
}: HlsVideoPlayerProps) {
  // The internal VideoPlayer handles its own <video> element.
  // This adapter attaches event listeners to the underlying video
  // element to fire the callbacks ModuleDetailPage expects.
  // Implementation: use a ref callback or effect to find the <video>
  // element inside the rendered VideoPlayer and attach timeupdate,
  // play, pause, ended listeners.

  return (
    <VideoPlayer
      src={src}
      poster={poster}
      className={cn(className)}
    />
  );
}
```

### Pattern 2: Event Forwarding via DOM Ref

**What:** The internal `VideoPlayer` owns the `<video>` element via its own `useRef`. The adapter needs to tap into native `<video>` events (`timeupdate`, `play`, `pause`, `ended`) without modifying `VideoPlayer`'s internal API. Two approaches exist:

**Option A (Recommended): Add callback props to internal VideoPlayer.**
Modify `video-player/VideoPlayer.tsx` to accept optional `onProgress`, `onPlay`, `onPause`, `onEnded` props and fire them from the existing `onTimeUpdate`, `onPlay`, `onPause` handlers on the `<video>` element. This is the cleanest approach -- it requires about 15 lines of changes to the internal component.

**Option B: DOM query from adapter.**
The adapter wraps `VideoPlayer` in a container div with a ref, then queries `containerRef.current.querySelector('video')` to attach event listeners. This avoids modifying the internal `VideoPlayer` but is fragile (depends on DOM structure).

**Trade-offs:** Option A is better because it's explicit, type-safe, and doesn't couple the adapter to DOM structure. The "don't modify video-player components" constraint from the project scope should be relaxed here -- adding optional callback props is a minimal, additive change that doesn't break the internal component's standalone usage.

**Example (Option A -- recommended changes to internal VideoPlayer):**
```typescript
// Added to VideoPlayerProps interface in video-player/VideoPlayer.tsx
interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title?: string;
  className?: string;
  // NEW: Optional callbacks for parent integration
  onProgress?: (percent: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
}
```

### Pattern 3: CSS Token Bridge (No Custom Tokens Needed)

**What:** The `video-player/` project defines custom CSS variables (`--player-bg`, `--player-controls-bg`, `--player-progress`, `--player-buffer`, `--player-track`) and corresponding Tailwind `player.*` color tokens. The main app does not have these.

**When to use:** When copying the video player components into the main app.

**Trade-offs:** Two options:
1. **Add the player CSS variables to the main app's `index.css`** and add the `player.*` Tailwind color config. This is the correct approach -- it keeps the player styling configurable via design tokens.
2. Replace all `player.*` references with inline `hsl()` values. This is worse -- it scatters magic values and removes configurability.

**What to copy:**
- From `video-player/src/index.css`: the `--player-*` CSS custom properties (6 variables in `:root`) and the `@layer components` rules (`.player-control-btn`, `.player-slider-*`, `.player-gradient-overlay`)
- From `video-player/tailwind.config.ts`: the `player.*` color entries and `shadow-primary`, `shadow-primary-lg` shadow entries
- The `animate-scale-in` and `animate-fade-in` keyframe/animation entries (some already exist in the main app's Tailwind config)

## Data Flow

### Video Playback Flow

```
[User clicks Play]
    |
    v
[VideoPlayer.handlePlayPause()]
    |
    v
[<video>.play() / .pause()]
    |
    v
[<video> fires native events: play, pause, timeupdate, ended]
    |
    +--> [VideoPlayer internal state: isPlaying, currentTime, duration, buffered]
    |         |
    |         +--> [VideoTimeline] renders seek bar
    |         +--> [VolumeControl] renders volume
    |         +--> [QualitySelector] renders quality menu
    |
    +--> [Adapter callbacks: onPlay(), onPause(), onProgress(percent), onEnded()]
              |
              v
         [ModuleDetailPage state: isPlaying, videoProgress, contentCompleted]
              |
              +--> Progress bar below video
              +--> Quiz unlock gating (contentCompleted === true)
              +--> Toast notifications
```

### HLS Initialization Flow

```
[VideoPlayer mounts with src prop]
    |
    v
[Check: is src an .m3u8 URL?]
    |
    +-- YES --> [Hls.isSupported()?]
    |               |
    |               +-- YES --> [new Hls() -> loadSource() -> attachMedia()]
    |               |               |
    |               |               +--> [MANIFEST_PARSED event -> extract quality levels]
    |               |               +--> [ERROR event -> auto-recovery for network/media errors]
    |               |
    |               +-- NO --> [Safari native HLS: video.src = url]
    |
    +-- NO --> [Plain video: video.src = url (MP4 fallback)]
```

### Quality Change Flow

```
[User selects quality in QualitySelector]
    |
    v
[QualitySelector.onQualityChange(newQuality)]
    |
    v
[VideoPlayer.handleQualityChange()]
    |
    v
[hlsRef.current.currentLevel = levelIndex | -1 for Auto]
    |
    v
[HLS.js switches ABR level -> video continues at new quality]
```

### Module Completion Flow (existing, preserved)

```
[Video reaches end]
    |
    v
[onEnded callback fires]
    |
    v
[ModuleDetailPage: setContentCompleted(true), setIsPlaying(false)]
    |
    v
[Quiz button appears: "Take Quiz (N Questions)"]
    |
    v
[User completes quiz -> ModuleQuiz.onComplete(score, total)]
```

## Build Order (Dependency Sequence)

The migration has clear dependency ordering. Each step depends on the previous.

### Phase 1: Foundation (no functional changes)

1. **Add `hls.js` to main app's `package.json`** -- The video-player project uses `hls.js@^1.6.15`. The main app needs this dependency before any player code can import it.
2. **Add player CSS tokens to main app** -- Copy the `--player-*` CSS custom properties into `src/index.css` and add `player.*` color config to `tailwind.config.ts`. Also add the `.player-control-btn` and `.player-gradient-overlay` utility classes. This is prerequisite for the Tailwind classes in the player components to resolve.
3. **Add missing Tailwind keyframes/animations** -- The video-player uses `animate-scale-in` and `animate-fade-in`. `scale-in` already exists in the main app's Tailwind config. `fade-in` needs to be added (it exists in the main app's CSS as a `@keyframes` rule but not in Tailwind config).

**Build order rationale:** CSS tokens and dependency installation are pure additions with zero risk to existing functionality. They can be verified independently (build succeeds, no visual changes).

### Phase 2: Copy Components

4. **Create `src/components/video-player/` directory** and copy the four files from `video-player/src/components/video-player/`: `VideoPlayer.tsx`, `VideoTimeline.tsx`, `VolumeControl.tsx`, `QualitySelector.tsx`, `index.ts`.
5. **Verify imports resolve** -- All copied components use `@/lib/utils` for `cn()` (already exists identically in main app) and `lucide-react` (already a dependency). `hls.js` import in `VideoPlayer.tsx` works because of Phase 1 step 1. No other imports from the video-player project are needed.

**Build order rationale:** Components are copied but not yet wired into any page. The app builds and the old video.js player still works. This is a safe checkpoint.

### Phase 3: Adapter + Integration

6. **Modify the copied `VideoPlayer.tsx`** to accept optional callback props (`onProgress`, `onPlay`, `onPause`, `onEnded`). These are additive -- existing internal behavior is unchanged when callbacks are not provided.
7. **Create `src/components/HlsVideoPlayer.tsx`** adapter that imports from `@/components/video-player` and passes through the callback props plus `src`, `poster`, `className`.
8. **Update `ModuleDetailPage.tsx`** -- Change the import from `VideoPlayer` to `HlsVideoPlayer`. The prop API is identical (`src`, `onProgress`, `onPlay`, `onPause`, `onEnded`), so `ModuleDetailPage` requires zero logic changes.

**Build order rationale:** This is the integration point. If anything breaks, revert `ModuleDetailPage` back to the old import and the app works again. The old `VideoPlayer.tsx` still exists as a rollback target.

### Phase 4: Cleanup

9. **Remove `src/components/VideoPlayer.tsx`** (the old video.js component).
10. **Remove `video.js` from `package.json`** and the extensive video.js CSS overrides in `src/index.css` (lines 217-391).
11. **Verify bundle size reduction** -- video.js is ~500KB minified; hls.js is ~70KB minified. Net savings of ~430KB.

**Build order rationale:** Cleanup only happens after the new player is verified working. The video.js CSS removal is substantial (~175 lines) but purely additive removal -- no risk of breaking anything since no component references video.js anymore.

## Anti-Patterns

### Anti-Pattern 1: Cross-Package Imports

**What people do:** Import directly from `video-player/src/components/video-player/VideoPlayer` using relative paths or Vite alias tricks to avoid copying files.
**Why it's wrong:** The `video-player/` directory has its own `package.json`, `tsconfig`, and Vite config. Cross-package imports create invisible dependency chains, break when either project's build config changes, and make the main app's dependency graph opaque. TypeScript path resolution also becomes fragile.
**Do this instead:** Copy the component files into `src/components/video-player/`. Four files, ~500 lines total. The duplication cost is negligible compared to the coupling cost of cross-package imports.

### Anti-Pattern 2: Modifying ModuleDetailPage's State Logic

**What people do:** Rewrite `ModuleDetailPage` to manage video state differently now that the player is changing. Maybe add refs to the internal video element, or restructure the progress tracking.
**Why it's wrong:** `ModuleDetailPage` has working quiz-gating, progress tracking, and toast notification logic. Changing its state management during a player swap doubles the risk surface and makes it hard to isolate bugs.
**Do this instead:** The adapter pattern preserves the exact same callback API. `ModuleDetailPage` should need zero state logic changes -- only an import change.

### Anti-Pattern 3: Attempting to Share shadcn/ui Components Between Projects

**What people do:** Try to import `video-player/src/components/ui/button.tsx` or similar shadcn components from the video-player project.
**Why it's wrong:** Both projects have their own shadcn/ui installations. The video-player's UI components are only used in its standalone demo page (`video-player/src/pages/Index.tsx`), not in the video player components themselves. The video player components (`VideoPlayer`, `VideoTimeline`, `VolumeControl`, `QualitySelector`) only use native HTML elements, `lucide-react` icons, and `cn()` from `@/lib/utils`.
**Do this instead:** Only copy the four files from `video-player/src/components/video-player/`. Ignore the `ui/`, `hooks/`, and `pages/` directories entirely.

### Anti-Pattern 4: Removing video.js Before Verifying HLS.js Player Works

**What people do:** Remove the old player and video.js dependency in the same commit as adding the new player.
**Why it's wrong:** If the new player has issues (styling, HLS initialization, mobile behavior), there's no quick rollback path. You'd need to revert the entire commit including the new player addition.
**Do this instead:** Keep both players in the codebase until the new one is verified. The old `VideoPlayer.tsx` and `video.js` dependency are inert when not imported -- they add build time but zero runtime cost.

## Integration Points

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `ModuleDetailPage` <-> `HlsVideoPlayer` | Props down, callbacks up: `src`, `poster`, `className` down; `onProgress(percent)`, `onPlay()`, `onPause()`, `onEnded()` up | Identical API to current video.js `VideoPlayer`. No page changes needed. |
| `HlsVideoPlayer` <-> `VideoPlayer` (internal) | Props pass-through: `src`, `poster`, `className`, `onProgress`, `onPlay`, `onPause`, `onEnded` | Adapter is thin -- almost pure pass-through after `VideoPlayer` is modified to accept callbacks. |
| `VideoPlayer` <-> sub-components | Props down only: `VideoTimeline` receives `currentTime`, `duration`, `buffered`, `onSeek`; `VolumeControl` receives `volume`, `isMuted`, `onVolumeChange`, `onMuteToggle`; `QualitySelector` receives `quality`, `qualities`, `onQualityChange` | All state lives in `VideoPlayer`. Sub-components are stateless presentational (aside from their own local UI state like hover/drag). |
| `VideoPlayer` <-> HLS.js | Imperative: `new Hls()`, `hls.loadSource()`, `hls.attachMedia()`, `hls.currentLevel = N` | HLS.js is managed via `useRef` and `useEffect` cleanup. Lifecycle is tied to `src` prop changes. |
| `VideoPlayer` <-> `<video>` element | Imperative via ref: `.play()`, `.pause()`, `.currentTime`, `.volume`, `.muted`. Event-driven: `onTimeUpdate`, `onLoadedMetadata`, `onProgress`, `onPlay`, `onPause` native events | Standard HTML5 video API. Works the same for HLS and MP4 sources. |

### External Dependencies to Add

| Dependency | Version | Purpose | Notes |
|------------|---------|---------|-------|
| `hls.js` | `^1.6.15` | HLS adaptive bitrate streaming | Already validated in video-player project. ~70KB minified. |

### External Dependencies to Remove

| Dependency | Version | Purpose | Notes |
|------------|---------|---------|-------|
| `video.js` | `^8.23.4` | Legacy video player | ~500KB minified. Remove after migration verified. |

## Key Compatibility Observations

1. **`cn()` utility is identical** in both projects (`clsx` + `tailwind-merge`). No bridging needed.
2. **`lucide-react` version matches** (`^0.462.0` in both). Icons used: `Play`, `Pause`, `Maximize`, `Minimize`, `Settings`, `Check`, `Volume2`, `VolumeX`, `Volume1`.
3. **React version matches** (`^18.3.1` in both). All hooks and patterns are compatible.
4. **Tailwind config structure matches** (same `hsl(var(--token))` pattern, same `tailwindcss-animate` plugin). The video-player simply has additional `player.*` tokens the main app needs.
5. **The video-player components do NOT use** `framer-motion`, `react-router-dom`, `@tanstack/react-query`, or any shadcn/ui components. They are self-contained with only `hls.js`, `lucide-react`, and `cn()` as external touchpoints.
6. **The existing mock data** uses MP4 URLs (`https://commondatastorage.googleapis.com/...BigBuckBunny.mp4`). The new `VideoPlayer` already handles both `.m3u8` and non-HLS sources (falls back to `video.src = url`), so existing mock data works without changes.

## Sources

- Direct codebase analysis of `src/components/VideoPlayer.tsx` (current video.js implementation)
- Direct codebase analysis of `video-player/src/components/video-player/` (all four components)
- Direct codebase analysis of `src/pages/ModuleDetailPage.tsx` (primary consumer)
- Direct codebase analysis of both `package.json` files (dependency comparison)
- Direct codebase analysis of both `tailwind.config.ts` files (token comparison)
- Direct codebase analysis of both `index.css` files (CSS variable comparison)
- HLS.js documentation on `Hls.isSupported()`, `currentLevel`, error recovery patterns (HIGH confidence -- verified against actual code in video-player)

---
*Architecture research for: HLS.js video player migration in ACES Training Client*
*Researched: 2026-02-25*
