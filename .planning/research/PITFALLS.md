# Pitfalls Research

**Domain:** Video player migration (video.js to HLS.js) in React/TypeScript training app
**Researched:** 2026-02-25
**Confidence:** HIGH (codebase analysis + official docs + community post-mortems)

## Critical Pitfalls

### Pitfall 1: Missing Callback API Parity Breaks Module Completion Tracking

**What goes wrong:**
The existing `VideoPlayer` exposes `onProgress`, `onPlay`, `onPause`, and `onEnded` callbacks that `ModuleDetailPage` depends on for tracking video completion and unlocking quizzes. The HLS.js `VideoPlayer` in `video-player/` does not expose any of these callbacks — it manages all playback state internally. Swapping the component without adding these props means `ModuleDetailPage` silently stops tracking progress, video completion never fires, and quizzes never unlock.

**Why it happens:**
The `video-player/` component was built as a standalone demo player, not as a drop-in replacement. Its `VideoPlayerProps` interface only has `src`, `poster`, `title`, and `className` — no event callbacks. Developers copy the component, see it renders video, and assume the migration is done without verifying the consumer's contract.

**How to avoid:**
Before touching any component code, extract the exact prop interface from the current `VideoPlayer` (`onProgress: (percent: number) => void`, `onPlay`, `onPause`, `onEnded`). Add these props to the new HLS.js `VideoPlayer` interface and wire them to the underlying `<video>` element events. Specifically:
- `onProgress` must fire from `timeupdate` events computing `(currentTime / duration) * 100`
- `onEnded` must fire from the `ended` event on the `<video>` element
- Write an integration test that renders `ModuleDetailPage` with the new player and verifies quiz unlock triggers after `onEnded` fires

**Warning signs:**
- Video plays but progress bar below player never moves
- "Take Quiz" button never appears after watching a video
- `ModuleDetailPage`'s `contentCompleted` state stays `false`

**Phase to address:**
Phase 1 (Component Integration) — this is the first thing to validate before any other work.

---

### Pitfall 2: HLS.js Memory Leak from Infinite Back Buffer on Long Training Videos

**What goes wrong:**
HLS.js defaults `backBufferLength` to `Infinity`, meaning it never frees played video segments from memory. For a training platform where workers watch 15-45 minute safety videos (often on budget Android phones or tablets at job sites), memory accumulates continuously. After 30-90 minutes of cumulative viewing across modules, the browser tab crashes or playback becomes unwatchable with stuttering and rebuffering.

**Why it happens:**
The `video-player/VideoPlayer.tsx` initializes HLS with `enableWorker: true` and `lowLatencyMode: true` but does not set `backBufferLength`. The default `Infinity` silently consumes memory. Developers test with short clips (the default Mux test stream is ~10 seconds) and never see the problem.

**How to avoid:**
Explicitly configure `backBufferLength: 30` in the HLS constructor options. For this training app's VOD content, 30 seconds is generous for backward seeking while preventing memory buildup. The configuration should look like:
```typescript
const hls = new Hls({
  enableWorker: true,
  backBufferLength: 30,
  maxBufferLength: 30,
});
```
Test with a real 20+ minute HLS stream and monitor memory in Chrome DevTools Performance tab during playback.

**Warning signs:**
- DevTools Memory tab shows linear growth during video playback
- Page becomes sluggish after watching 2-3 training modules without page reload
- Rebuffering increases later in longer videos
- Field workers report "app freezing" mid-video on mobile devices

**Phase to address:**
Phase 1 (Component Integration) — set this in the initial HLS config, not as a later optimization.

---

### Pitfall 3: iOS Safari Breaks Because HLS.js Does Not Support MediaSource API on iOS

**What goes wrong:**
HLS.js relies on the MediaSource Extensions (MSE) API, which iOS Safari does not support (all browsers on iOS use WebKit, so this affects Chrome on iOS too). `Hls.isSupported()` returns `false` on iOS. The existing `video-player/VideoPlayer.tsx` has a Safari fallback path that sets `video.src = src` directly when `canPlayType('application/vnd.apple.mpegurl')` is true, but this fallback only handles HLS sources (`.m3u8`). If the mock data uses `.mp4` URLs (which it currently does — `BigBuckBunny.mp4`), this path works by accident. But once real HLS streams are used, the quality selector, buffering visualization, and any HLS.js-dependent features silently become non-functional on iOS because the `hlsRef` is `null`.

**Why it happens:**
Developers test primarily on desktop Chrome where MSE is available. The Safari native fallback path in the existing code sets `qualities` to `['Auto']` only and leaves `hlsRef.current` as `null`. Any code that touches `hlsRef.current` (like `handleQualityChange`) silently no-ops. Construction workers frequently use iPhones, making this a critical platform.

**How to avoid:**
- Test the player on a real iOS device (or Safari in iOS simulator) with an actual `.m3u8` stream early in development
- Accept that quality selection is not available on iOS Safari native HLS — hide the `QualitySelector` component when `hlsRef.current` is `null`
- Add `playsInline` attribute to the `<video>` element to prevent iOS from forcing fullscreen on play
- Consider whether iOS's built-in quality adaptation is acceptable for the training use case (it usually is)

**Warning signs:**
- Quality selector dropdown shows only "Auto" on iOS
- `Hls.isSupported()` returns `false` in console on iOS
- Video plays but player controls for quality do nothing
- iOS opens video in native fullscreen player instead of inline

**Phase to address:**
Phase 2 (Mobile/Cross-Browser Testing) — but the `playsInline` attribute should be added in Phase 1.

---

### Pitfall 4: Orphaned video.js CSS Creates Visual Conflicts and Bundle Bloat

**What goes wrong:**
The current `src/index.css` contains approximately 170 lines of `.video-js` custom CSS overrides (lines 217-391). The `VideoPlayer.tsx` imports `video.js/dist/video-js.css`. After removing the `video.js` package from `package.json`, the import will cause a build error (caught quickly). But the 170 lines of `.video-js` custom CSS in `index.css` will remain as dead code. Worse, if the video.js npm package is removed but the CSS import is deleted without removing the custom overrides, those selectors stay in the production bundle — adding ~4KB of dead CSS. Video.js also dynamically injects `<style>` elements into the `<head>` at runtime; if any initialization code runs before cleanup, those styles can interfere with the new player's controls.

**Why it happens:**
Developers focus on swapping the component and removing the npm dependency. They forget about the extensive custom CSS overrides because those styles are in `index.css`, not in the component file. The video.js CSS is spread across three locations: the npm package CSS, the custom overrides in `index.css`, and runtime-injected styles.

**How to avoid:**
Create a checklist of all video.js artifacts to remove:
1. `video.js` from `package.json` dependencies
2. `import 'video.js/dist/video-js.css'` from `VideoPlayer.tsx`
3. All `.video-js` selector blocks in `src/index.css` (lines 217-391)
4. The `video-player-wrapper` class if it had video.js-specific styles
5. Search the entire codebase for `video.js`, `video-js`, and `videojs` strings to catch any remaining references

Additionally, the new player needs its own CSS — specifically the `player-control-btn`, `player-gradient-overlay`, and CSS custom properties (`--player-bg`, `--player-controls-bg`, etc.) from `video-player/src/index.css` and the `player` color tokens from `video-player/tailwind.config.ts`, which the main app does not currently have.

**Warning signs:**
- Build succeeds but `index.css` still contains `.video-js` selectors
- Bundle analyzer shows video.js CSS in production output
- New player controls have unexpected hover states or z-index issues from conflicting selectors

**Phase to address:**
Phase 3 (Cleanup & Removal) — dedicated cleanup phase after the new player is verified working.

---

### Pitfall 5: HLS.js Destroy/Cleanup Race Condition on React Re-renders

**What goes wrong:**
The HLS.js initialization `useEffect` in `video-player/VideoPlayer.tsx` has a dependency on `[src]`. When `src` changes (e.g., navigating between training modules without a full page remount), React runs the cleanup function (`hls.destroy()`) and immediately re-runs the effect to create a new HLS instance. If the old HLS instance is still processing network requests or media operations when `destroy()` is called, it can throw errors or leave the video element in a broken state where the new HLS instance fails to attach.

The current video.js player has the same pattern but video.js handles this internally with `isDisposed()` checks. HLS.js `destroy()` is synchronous but media detachment may not complete instantly.

**Why it happens:**
React Strict Mode in development runs effects twice, which surfaces this issue during development (effects mount, unmount, remount). In production this happens when users navigate between modules quickly. The `video-player/VideoPlayer.tsx` also sets `video.src = src` directly on the `<video>` element (line 258) while simultaneously having HLS.js manage the source — this double-assignment can cause the browser to start loading the raw m3u8 URL as a regular file while HLS.js is trying to parse it.

**How to avoid:**
- Remove the `src={src}` attribute from the `<video>` element — let HLS.js (or the Safari fallback) set the source exclusively
- Add a guard in the cleanup to call `hls.stopLoad()` before `hls.destroy()` to cancel pending network requests
- Consider adding a small state machine (`idle` -> `loading` -> `ready` -> `error`) to prevent overlapping initialization
- Verify cleanup works by testing rapid navigation between two different module detail pages

**Warning signs:**
- Console errors like `Uncaught TypeError: Cannot read properties of null` during navigation
- Video shows loading spinner indefinitely after navigating between modules
- React Strict Mode console shows HLS errors on initial page load in development
- Network tab shows two simultaneous requests for the same manifest

**Phase to address:**
Phase 1 (Component Integration) — fix the double-source assignment and cleanup ordering immediately.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Copying all video-player/ components verbatim without adapting to main app patterns | Fast integration, no rewrite | Two divergent component sets with different patterns; video-player/ uses custom CSS classes while main app uses Tailwind utilities. Copied components import from `@/lib/utils` which may resolve differently. | Acceptable for initial migration only if followed by Phase 2 style harmonization |
| Keeping the hardcoded Mux test stream as default src (`https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8`) | Quick demo/testing | Ships to production pointing at third-party test infrastructure; URL could change or rate-limit at any time | Never — remove the default before merge |
| Not adding `hls.js` type definitions or version-pinning | Faster initial setup | HLS.js APIs change between major versions; `hls.currentLevel` vs `hls.loadLevel` behavior has changed historically | Never — pin to `^1.6.x` in package.json |
| Leaving keyboard event listeners on `window` instead of scoping to player container | Keyboard shortcuts work immediately | Space bar pauses video when user is typing in a form field elsewhere on the page; arrow keys conflict with page scrolling; M key triggers mute when typing in search | Never for this app — training pages have forms and quizzes alongside the player |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Mock data video URLs | Mock data uses `.mp4` URLs (`BigBuckBunny.mp4`) which bypass HLS.js entirely — the `isHlsSource` check sees no `.m3u8` and falls through to direct `video.src` assignment. This means HLS.js features (quality selector, buffer visualization) are never tested until real streams arrive. | Add at least one mock module with an `.m3u8` URL (Mux test streams work for development). Test both code paths. |
| Tailwind config tokens | The video-player/ project defines `player` color tokens (`player.bg`, `player.controls`, etc.) and CSS custom properties (`--player-bg`) that the main app's `tailwind.config.ts` does not have. Copying components without merging configs produces broken styles. | Merge the `player` color tokens from `video-player/tailwind.config.ts` into the main app's Tailwind config, and copy the CSS custom properties and `@layer components` rules from `video-player/src/index.css` into `src/index.css`. |
| react-router-dom version mismatch | The main app uses `react-router-dom@^7.13.0` while `video-player/` uses `@^6.30.1`. If any video-player component imports from react-router-dom, it could cause version conflicts. | Verify no video-player components depend on react-router-dom before copying. (Current components do not, but `NavLink.tsx` in video-player does.) |
| Fullscreen API on mobile | `requestFullscreen()` on the container div works on desktop but iOS Safari requires `webkitRequestFullscreen()` on the `<video>` element itself, not a parent div. The current implementation calls `containerRef.current.requestFullscreen()` which fails silently on iOS. | Add vendor-prefixed fallbacks: check for `webkitRequestFullscreen` on the video element. On iOS, consider using the video element's native fullscreen via `webkitEnterFullScreen()`. |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| HLS.js web worker creating Blob URLs that are never revoked | Slow memory leak visible in DevTools; worker Blob URLs accumulate in memory | Ensure `hls.destroy()` is called on every unmount — it handles worker cleanup. The current effect cleanup does this correctly, but only if the cleanup runs (verify no early returns skip it). | After 10+ module navigations in a single session without page reload |
| `timeupdate` event firing 4-15 times per second with `setState` on every fire | Excessive React re-renders during playback causing jank, especially with the complex `ModuleDetailPage` component tree | Throttle the `onProgress` callback to fire at most once per second. The current video.js player fires this on every `timeupdate` without throttling — fix this in the new implementation. | Noticeable on low-end devices; ~250+ unnecessary re-renders per minute of video |
| Loading HLS.js eagerly when most page views don't include video | HLS.js is ~70KB gzipped. Added to the main bundle, it increases initial load for every page (dashboard, training list, safety page, profile) even though only `ModuleDetailPage` uses video. | Use `React.lazy()` for the VideoPlayer component or dynamic `import('hls.js')` inside the effect. Vite's code splitting handles this automatically if the import is dynamic. | Immediately on deployment — affects every page's TTI |
| Video element not releasing resources when component unmounts | Browser continues buffering/decoding after navigation away from module page | In cleanup: call `video.pause()`, set `video.src = ""`, and call `video.load()` to release the media resource before HLS destroy. | After navigating away from 3-5 modules; browser tab memory grows linearly |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Quality selector showing "Auto, 240p, 360p, 480p, 720p, 1080p, 2160p" for every stream regardless of actual available qualities | Confuses workers; selecting "4K" on a 720p stream does nothing or causes errors | Only display qualities from `MANIFEST_PARSED` event's `data.levels`. The current code does this correctly, but test with real streams to verify. |
| Controls auto-hiding after 3 seconds with no way to bring them back on touch devices | Workers on tablets/phones tap the video expecting controls but the click event triggers play/pause instead of showing controls | Separate tap-to-show-controls from tap-to-play/pause on touch devices. First tap shows controls, second tap (on play button) toggles playback. The current implementation uses `onClick={handlePlayPause}` on the video element which conflicts with control visibility. |
| No loading/buffering indicator during initial HLS manifest fetch | Worker taps play, nothing happens for 1-3 seconds on slow cell connections, they tap again (triggering pause), creating a confusing play/pause loop | Add a visible spinner/loading state between "play pressed" and "first frame rendered". Use HLS.js `FRAG_LOADING` and `FRAG_LOADED` events or the video element's `waiting` and `playing` events. |
| Volume slider using mouse events only — not usable on touch devices | Mobile workers cannot adjust volume (VolumeControl uses `onMouseDown`, `onMouseMove`, `onMouseUp` exclusively) | Add touch event handlers (`onTouchStart`, `onTouchMove`, `onTouchEnd`) to the volume slider, or use a native `<input type="range">` which handles both. |

## "Looks Done But Isn't" Checklist

- [ ] **Callback API:** `onProgress` fires with percentage values 0-100 matching the old player's contract — verify `ModuleDetailPage` progress bar fills correctly
- [ ] **onEnded fires exactly once:** HLS.js can sometimes trigger the `ended` event multiple times on loop or when the browser re-seeks to the end — verify `contentCompleted` doesn't toggle
- [ ] **MP4 fallback:** Test with the existing mock data MP4 URL (`BigBuckBunny.mp4`) — the player must still work when HLS.js is not needed
- [ ] **HLS stream test:** Test with at least one `.m3u8` URL to verify quality selection, buffer visualization, and adaptive bitrate actually work
- [ ] **Mobile playback:** Add `playsInline` attribute to `<video>` element — without this, iOS forces fullscreen
- [ ] **Keyboard scope:** Verify Space/M/F keyboard shortcuts don't fire when focus is on quiz answers or form fields
- [ ] **video.js removal complete:** `grep -r "video.js\|video-js\|videojs" src/` returns zero matches
- [ ] **CSS cleanup:** No `.video-js` selectors remain in `src/index.css`
- [ ] **Player CSS added:** `--player-bg` and related CSS custom properties exist in `src/index.css`; `player` color tokens exist in `tailwind.config.ts`
- [ ] **Bundle size:** `video.js` (~500KB) removed from production bundle; `hls.js` (~70KB) ideally code-split to video page only

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Missing callback API (Pitfall 1) | LOW | Add `onProgress`/`onPlay`/`onPause`/`onEnded` props to new component; wire to video element events. ~30 min fix. |
| Memory leak from infinite back buffer (Pitfall 2) | LOW | Add `backBufferLength: 30` to HLS config object. One-line fix, but requires testing to verify. |
| iOS Safari broken (Pitfall 3) | MEDIUM | Quality selector needs conditional rendering; fullscreen needs vendor prefixes; `playsInline` attribute needed. Requires iOS testing device/simulator. |
| Orphaned video.js CSS (Pitfall 4) | LOW | Delete CSS blocks and search for remaining references. Tedious but straightforward. |
| HLS cleanup race condition (Pitfall 5) | MEDIUM | Remove double source assignment, add `stopLoad()` before `destroy()`, test rapid navigation. Requires careful effect restructuring. |
| Keyboard shortcuts conflicting with forms (Technical Debt) | LOW | Scope event listeners to player container ref instead of `window`. Straightforward refactor. |
| Touch controls not working (UX) | MEDIUM | Add touch event handlers to VolumeControl and VideoTimeline. May need to rethink control interaction model for mobile. |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Missing callback API (Pitfall 1) | Phase 1: Component Integration | `ModuleDetailPage` progress bar fills and quiz unlocks after video completion |
| Memory leak (Pitfall 2) | Phase 1: Component Integration | Chrome DevTools Memory tab stays flat during 10-minute playback |
| iOS Safari (Pitfall 3) | Phase 2: Mobile/Cross-Browser | Manual test on iOS Safari with `.m3u8` stream; quality selector hidden; video plays inline |
| Orphaned CSS (Pitfall 4) | Phase 3: Cleanup & Removal | `grep -r "video.js\|video-js\|\.video-js" src/` returns empty; bundle size decreased |
| Cleanup race condition (Pitfall 5) | Phase 1: Component Integration | Rapid navigation between modules produces no console errors; no stuck loading spinners |
| Keyboard scoping | Phase 2: Mobile/Cross-Browser | Space bar in quiz text input does not pause video |
| Touch controls | Phase 2: Mobile/Cross-Browser | Volume and timeline work on touch devices |
| Bundle code-splitting | Phase 3: Cleanup & Removal | Vite bundle analyzer shows hls.js in a separate chunk loaded only on module detail page |

## Sources

- [Mux: HLS.js cautionary tale on QoE and memory](https://www.mux.com/blog/an-hls-js-cautionary-tale-qoe-and-video-player-memory) — HIGH confidence (authoritative vendor, first-hand performance data)
- [HLS.js GitHub: Memory leak with multiple players (#1220)](https://github.com/video-dev/hls.js/issues/1220) — HIGH confidence (official issue tracker)
- [HLS.js GitHub: Worker Blob memory leak (#780)](https://github.com/video-dev/hls.js/issues/780) — HIGH confidence
- [HLS.js GitHub: iOS Safari support discussion (#3998)](https://github.com/video-dev/hls.js/issues/3998) — HIGH confidence
- [HLS.js GitHub: currentLevel not flushing buffer (#2143)](https://github.com/video-dev/hls.js/issues/2143) — HIGH confidence
- [HLS.js GitHub: Detecting current quality level (#5082)](https://github.com/video-dev/hls.js/issues/5082) — HIGH confidence
- [HLS.js GitHub: Setting currentLevel pauses video (#3336)](https://github.com/video-dev/hls.js/issues/3336) — HIGH confidence
- [Video.js GitHub: Global CSS overrides (#1880)](https://github.com/videojs/video.js/issues/1880) — MEDIUM confidence
- [Aha Engineering: Fullscreen API with React](https://www.aha.io/engineering/articles/using-the-fullscreen-api-with-react) — MEDIUM confidence
- Codebase analysis: `src/components/VideoPlayer.tsx`, `video-player/src/components/video-player/VideoPlayer.tsx`, `src/pages/ModuleDetailPage.tsx`, `src/index.css`, `video-player/src/index.css`, `package.json` — HIGH confidence (direct source inspection)

---
*Pitfalls research for: video.js to HLS.js migration in ACES Training Client*
*Researched: 2026-02-25*
