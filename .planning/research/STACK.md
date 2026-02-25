# Stack Research

**Domain:** Video Player Migration (video.js to HLS.js) in React/TypeScript Training Platform
**Researched:** 2026-02-25
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| hls.js | ^1.6.15 | HLS adaptive bitrate streaming engine | Already proven in the `video-player/` prototype. Half the bundle size of video.js (~280KB min vs ~600KB+ min). Ships its own TypeScript types. Active maintenance by video-dev org. The standard HLS engine used by Mux Player, JW Player, and most custom players in 2025. |
| React (existing) | ^18.3.1 | UI framework | No change. HLS.js integrates cleanly via `useRef` + `useEffect` hooks with proper cleanup. The `video-player/` components already demonstrate this pattern. |
| lucide-react (existing) | ^0.462.0 | Player control icons (Play, Pause, Maximize, Volume, Settings) | No change. Already used throughout the app and in the `video-player/` components. Avoids adding another icon dependency. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| hls.js (full build) | ^1.6.15 | Full HLS feature set including subtitles, alternate audio, EME/DRM | Default choice. Use this unless bundle size becomes a measured problem. The training platform may need subtitles for accessibility compliance. |
| hls.js/dist/hls.light | ^1.6.15 | Stripped HLS build without subtitles, alternate audio, CMCD, EME/DRM | Only if bundle size analysis shows hls.js is a bottleneck AND no subtitle/DRM features are needed. Saves ~25% of the hls.js bundle. Do NOT use this as default. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vite (existing) | Build and dev server | No change. HLS.js works with Vite out of the box. Tree-shaking is handled by the bundler. |
| TypeScript (existing) | Type safety | No change. hls.js ships built-in `.d.ts` types since v1.x. Do NOT install `@types/hls.js` -- it is a deprecated stub package that redirects to the built-in types. |

## Installation

```bash
# Add hls.js to main app
npm install hls.js@^1.6.15

# Remove video.js after migration is complete
npm uninstall video.js
```

No dev dependencies needed. No `@types` packages needed.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| hls.js (direct) | video.js 8 with VHS plugin | Never for this project. video.js 8 already bundles VHS (videojs-http-streaming) for HLS, but we are specifically migrating AWAY from video.js because: (1) video.js is 2-3x the bundle size, (2) video.js uses imperative DOM manipulation incompatible with React patterns, (3) the `video-player/` prototype already has working HLS.js components, (4) video.js CSS theming fights against Tailwind/shadcn design tokens. |
| hls.js (direct) | react-hls-player | Never. Last published 5 years ago (v3.0.7). Unmaintained. Adds an unnecessary wrapper over hls.js that reduces control over the player lifecycle. The `video-player/` components already provide a better React integration than this package ever did. |
| hls.js (direct) | react-player (by Mux) | Only if you need multi-source support (YouTube, Vimeo, Dash, HLS, MP4 all in one component). Overkill for this project which only needs HLS + MP4 fallback. Adds unnecessary abstraction when we already have purpose-built components. |
| hls.js (direct) | Shaka Player | Never for this project. Shaka is Google's DASH-first player. While it supports HLS, it is double the size of hls.js and optimized for DASH use cases. HLS.js is the community standard for HLS-specific workloads. |
| hls.js (direct) | mux-player-react / media-chrome | Interesting but wrong fit. mux-player-react is built ON TOP of hls.js with Web Components (media-chrome). It is designed for Mux's hosting platform. Adds an extra abstraction layer and Web Component dependency. Our `video-player/` components already provide equivalent functionality with tighter design system integration. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| video.js | 600KB+ min bundle, imperative DOM manipulation that fights React, requires separate CSS theming that conflicts with Tailwind, the entire purpose of this migration is removing it | hls.js direct integration with custom React components |
| `@types/hls.js` | Deprecated stub package. hls.js ships its own TypeScript definitions since v1.0. Installing this will cause type conflicts or do nothing. | Just `npm install hls.js` -- types are included |
| react-hls-player | Abandoned (5 years since last publish). Thin wrapper that limits control. | Direct hls.js integration via useRef/useEffect, which the `video-player/` components already demonstrate |
| Any "React video player" wrapper library | Adds abstraction over the native `<video>` element and hls.js that reduces control over quality selection, error recovery, and UI customization. The whole point of the migration is purpose-built controls. | The existing `video-player/` component set (VideoPlayer, QualitySelector, VolumeControl, VideoTimeline) |
| hls.js canary builds | Tracks master branch. Not stable. Can break between builds. | Stable releases only (^1.6.15) |

## Integration Pattern

**The standard 2025 approach for HLS.js in React (and the pattern already used in `video-player/`):**

```typescript
// 1. Feature detection with Safari native fallback
if (Hls.isSupported()) {
  // Chrome, Firefox, Edge -- use hls.js with MSE
  const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
  hls.loadSource(src);
  hls.attachMedia(videoElement);
} else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
  // Safari (macOS, iOS, iPadOS) -- native HLS support
  videoElement.src = src;
}

// 2. Cleanup in useEffect return
return () => { hls.destroy(); };

// 3. Quality levels from MANIFEST_PARSED event
hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
  const levels = data.levels.map(level => `${level.height}p`);
});

// 4. Error recovery pattern
hls.on(Hls.Events.ERROR, (_, data) => {
  if (data.fatal) {
    switch (data.type) {
      case Hls.ErrorTypes.NETWORK_ERROR: hls.startLoad(); break;
      case Hls.ErrorTypes.MEDIA_ERROR: hls.recoverMediaError(); break;
      default: hls.destroy(); break;
    }
  }
});
```

This is exactly the pattern used in `video-player/src/components/video-player/VideoPlayer.tsx`. No changes to the HLS.js integration approach are needed -- the prototype follows current best practices.

## Key Migration Decisions

### Copy Components vs. Import from Sibling Directory
**Decision: Copy components into `src/components/video-player/`**
- Avoids cross-package import complexity (different `tsconfig.json`, different `package.json`)
- Keeps the main app self-contained
- Allows adapting the component APIs to match what `ModuleDetailPage` expects (adding `onProgress`, `onPlay`, `onPause`, `onEnded` callbacks)
- The `video-player/` directory can remain as a reference/playground

### Callback API Bridge
**The existing video.js VideoPlayer exposes:**
```typescript
interface VideoPlayerProps {
  src?: string;
  poster?: string;
  onProgress?: (percent: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  className?: string;
}
```

**The new HLS.js VideoPlayer needs to add these callbacks** to its existing interface. The `video-player/` prototype handles play/pause/time internally but does not expose these callbacks. The migration must add them so `ModuleDetailPage` continues working without changes.

### Safari Quality Selection Limitation
On Safari (native HLS), quality level selection via `hls.currentLevel` is not available because hls.js is not used. The QualitySelector should either be hidden or show only "Auto" on Safari. The existing `video-player/` prototype handles this correctly by defaulting to `['Auto']` when hls.js is not in use.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| hls.js@^1.6.15 | React 18.x | No React-specific code in hls.js. Works via refs to native `<video>` element. |
| hls.js@^1.6.15 | Vite 5.x | Standard ESM package. Tree-shakeable. No special Vite config needed. |
| hls.js@^1.6.15 | TypeScript 5.x | Ships built-in `.d.ts` types. No additional type packages needed. |
| hls.js@^1.6.15 | iOS Safari 17.1+ | hls.js can use MSE on iOS 17.1+. Older iOS uses native HLS fallback. |
| hls.js@^1.6.15 | All modern browsers | Chrome 39+, Firefox 42+, Edge (Chromium), Safari 9+ |

## Bundle Size Impact

| Change | Size Impact | Confidence |
|--------|-------------|------------|
| Remove video.js@8.23.4 | Saves ~600KB+ minified (video.js core + VHS plugin + CSS) | HIGH -- documented in multiple GitHub issues |
| Add hls.js@1.6.15 | Adds ~280KB minified (~90KB gzipped) | MEDIUM -- based on Mux analysis showing hls.js is ~52% of their 540KB total player bundle |
| Net change | ~300KB+ reduction in minified bundle | MEDIUM -- exact savings depend on tree-shaking, but directionally correct |

## Sources

- [hls.js GitHub repository](https://github.com/video-dev/hls.js) -- feature list, browser support, API patterns (HIGH confidence)
- [hls.js npm page](https://www.npmjs.com/package/hls.js) -- v1.6.15 is latest stable, ships own types (HIGH confidence)
- [hls.js GitHub releases](https://github.com/video-dev/hls.js/releases) -- v1.6.15 released Nov 19, 2024; v1.7.0-alpha.0 in development (HIGH confidence)
- [video.js bundle size issue #7903](https://github.com/videojs/video.js/issues/7903) -- documents video.js bundle size concerns (HIGH confidence)
- [Mux blog: What is a video playback engine](https://www.mux.com/blog/what-is-a-video-playback-engine) -- hls.js is 52.4% of Mux Player bundle; confirms hls.js is roughly half the size of video.js/shaka (MEDIUM confidence)
- [hls.js bundle size optimization issue #4936](https://github.com/video-dev/hls.js/issues/4936) -- documents hls.light build saving ~25% (MEDIUM confidence)
- [hls.js TypeScript types issue #1985](https://github.com/video-dev/hls.js/issues/1985) -- confirms built-in types, @types/hls.js is deprecated stub (HIGH confidence)
- [VideoSDK HLS.js 2025 Guide](https://www.videosdk.live/developer-hub/hls/hls-js) -- confirms hls.js as the standard HLS engine in 2025 (LOW confidence -- commercial blog)
- Existing `video-player/` directory in this repository -- working prototype confirming hls.js@^1.6.15 integration patterns (HIGH confidence)

---
*Stack research for: Video Player Migration (video.js to HLS.js)*
*Researched: 2026-02-25*
