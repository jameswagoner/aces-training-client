# Feature Research

**Domain:** Construction safety training video player (HLS.js migration from video.js)
**Researched:** 2026-02-25
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Play/pause | Fundamental video interaction; every video player has this | LOW | Already built in video-player/ component. Click-to-toggle on video area + button in controls bar. |
| Seek/scrub timeline | Users need to rewind missed safety instructions or jump ahead to review specific sections | LOW | Already built in VideoTimeline.tsx with drag support, hover time tooltip, and buffer visualization. |
| Volume control with mute toggle | Audio is essential for training narration; mute needed for shared spaces (job site trailers) | LOW | Already built in VolumeControl.tsx with expanding slider on hover and three-state icon (muted/low/high). |
| Fullscreen mode | Training videos need to be viewable without distractions; standard expectation on all players | LOW | Already built with Fullscreen API. Minimize/Maximize icons toggle. |
| Buffering indicator | Poor job-site connectivity makes buffering common; users need to know the player is working, not broken | LOW | Already built. Buffer progress shown in timeline track as a lighter overlay bar. |
| Adaptive bitrate streaming (ABR) | Construction workers watch on varying connections (WiFi in trailer vs. 4G on site); quality must auto-adjust | MEDIUM | Core HLS.js capability. Already implemented with `enableWorker: true` and `lowLatencyMode: true`. HLS.js handles ABR switching automatically. |
| Quality selection (manual override) | Workers on known-bad connections should be able to force lower quality to avoid constant buffering | MEDIUM | Already built in QualitySelector.tsx. Parses HLS manifest levels (720p, 1080p, etc.) and allows manual or Auto selection. |
| Keyboard shortcuts | Accessibility baseline (WCAG) and power-user expectation; Space for play/pause, arrow keys for seek | LOW | Already implemented: Space (play/pause), M (mute), F (fullscreen), Arrow Left/Right (seek 10s). |
| Mobile-responsive controls | Majority of construction workers will use phones/tablets on site; controls must be touch-friendly | MEDIUM | Partially built. Auto-hide controls on play (3s timeout). Needs touch event handling (current implementation is mouse-only). |
| Error recovery | Network drops on job sites are frequent; player must retry, not die | MEDIUM | Already implemented for fatal errors: network errors call `hls.startLoad()`, media errors call `hls.recoverMediaError()`. Non-fatal errors handled by HLS.js internally. |
| Playback speed control (0.5x - 2x) | Training videos often contain sections workers already know; speed control respects their time. Standard on YouTube, every LMS | LOW | NOT built in current video-player/. The old video.js player had `playbackRates: [0.5, 1, 1.25, 1.5, 2]`. Must add to new player. |
| Video progress callback API | ModuleDetailPage tracks completion percentage to unlock quizzes; without this, the training flow breaks | LOW | NOT in current video-player/ component props. Old player exposes `onProgress`, `onPlay`, `onPause`, `onEnded`. Must add these callback props to the new HLS player. |
| Non-HLS fallback (MP4) | Current mock data uses `.mp4` URLs; some training content may not be HLS-encoded | LOW | Already handled. Player checks for `.m3u8` extension; falls back to native `video.src` for non-HLS content. Safari uses native HLS. |
| Loading state / spinner | Users need visual feedback while HLS manifest is being parsed and first segment loads | LOW | NOT explicitly built. Large center play button shows when paused, but no spinner during initial load or rebuffering mid-playback. |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Resume where left off | Construction workers get interrupted constantly (radio calls, equipment arrivals, weather). Resuming at exact timestamp instead of restarting = major time saver | MEDIUM | Requires persisting `currentTime` per video per user. Can use localStorage for MVP, server-side for production. Neither player currently implements this. |
| Progress persistence across devices | Worker starts on phone at site, finishes on tablet in trailer. Seamless cross-device experience valued in field environments | HIGH | Requires server-side storage of playback position. Depends on auth system (currently mocked). Defer until backend is real. |
| Closed captions / subtitles (WebVTT) | Job sites are LOUD. Captions let workers follow training content near heavy equipment. Also: accessibility compliance, multilingual crews (Spanish common in construction) | MEDIUM | HLS.js supports WebVTT subtitle tracks in the manifest. Needs UI for toggling captions on/off and selecting language. Not built in current player. |
| Picture-in-Picture (PiP) | Workers can reference safety procedures while navigating other parts of the app (e.g., filling out an incident report while a related video plays) | LOW | Browser PiP API is straightforward. `video.requestPictureInPicture()`. Not built but easy to add. |
| Prevent seek-ahead for compliance | OSHA compliance training often requires proof that the worker watched the entire video, not just skipped to the end. Disabling forward-seek on first watch satisfies auditors | MEDIUM | Requires tracking "highest watched position" and clamping seek to that value. Not built. Important differentiator for compliance-focused clients. |
| Playback analytics / heatmap | Know which sections workers rewatch (indicates confusion) and which they skip (indicates irrelevance). Informs content improvement | HIGH | Requires event tracking infrastructure. Sampling `currentTime` at intervals, aggregating per-video. Defer to post-MVP. |
| Touch gesture controls | Swipe to seek, double-tap sides to skip 10s forward/back (YouTube-style). Construction workers often have gloves — large touch targets matter | MEDIUM | Not built. Requires touch event listeners distinct from mouse events. Important for mobile-first field use. |
| Thumbnail preview on seek | Shows a frame preview when hovering/dragging the timeline scrubber. Helps workers find the exact safety procedure they need to review | HIGH | HLS.js recently added i-frame-only instance support for thumbnail generation. Requires server-side thumbnail sprite generation or I-frame playlist in HLS manifest. Defer. |
| Auto-pause on tab/app switch | Training compliance: if a worker switches to another tab or app, pause the video so they can't claim they "watched" it while doing something else | LOW | `document.visibilitychange` event. Simple to implement. Good compliance signal. |
| Offline playback (Service Worker cache) | Job sites often have intermittent or no connectivity. Downloading training videos over WiFi in the trailer, then watching on the roof = real workflow | HIGH | PWA support already exists (manifest.json, service worker). But caching HLS segments via Service Worker is complex — need to cache the manifest + all segments. Consider caching a single-quality MP4 fallback instead. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| DRM / content encryption | "Protect our proprietary training content" | Massive complexity (Widevine/FairPlay licensing, key server infrastructure). Training videos have near-zero piracy risk — nobody is bootlegging fall-protection training. DRM also breaks offline playback and debugging | Signed URLs with expiration for basic access control. Token-based auth on the CDN. Watermarking if truly paranoid. |
| Live streaming support | "Stream safety meetings to remote crews" | Different infrastructure (ingest servers, encoding pipeline, LL-HLS tuning). Completely different use case from on-demand training modules. HLS.js supports it technically, but the UX/backend is a different product | Use Zoom/Teams for live meetings. Keep this player focused on on-demand training content. |
| Social features (comments, reactions, sharing) | "Let workers discuss the training video" | Adds moderation burden, distracts from training completion, creates liability (workers posting unsafe content on company platform). Discussion belongs in a separate forum or in-person toolbox talks | Link to a separate discussion thread or use the quiz/form system for structured feedback. |
| Video editing / annotation in-player | "Let supervisors mark up videos with notes" | Turns a player into an editor. Massive scope, poor UX in a mobile context. Annotations are better done during content creation, not consumption | Use a separate annotation tool during content authoring. Deliver final annotated video to workers. |
| Chromecast / AirPlay | "Cast to the big screen in the break room" | Adds device discovery, casting protocol support, remote control state sync. Break room TV viewing is a nice-to-have for group sessions but not core workflow | Use browser tab casting or native device mirroring. Not worth custom implementation. |
| Playback speed > 2x | "I want to get through training faster" | Defeats the purpose of safety training. Audio becomes unintelligible. OSHA-style compliance may require minimum watch time. Enabling 3x+ signals "this training doesn't matter" | Cap at 2x. If content is truly too slow, fix the content, not the playback speed. |
| Custom video player skin theming | "We want the player to match our brand perfectly" | Endless customization requests. Current Tailwind/shadcn design system provides enough visual consistency. Full theming engine adds complexity for little user value | Style via CSS variables tied to the existing design system. No theming engine. |

## Feature Dependencies

```
[HLS.js initialization]
    |-- requires --> [Adaptive bitrate streaming]
    |                    |-- enables --> [Quality selection UI]
    |                    |-- enables --> [Closed captions] (if tracks in manifest)
    |
    |-- requires --> [Video element + controls overlay]
                         |-- requires --> [Play/pause]
                         |-- requires --> [Seek timeline]
                         |-- requires --> [Volume control]
                         |-- requires --> [Fullscreen toggle]
                         |-- enables --> [Playback speed control]
                         |-- enables --> [Keyboard shortcuts]

[Video progress callback API]
    |-- required by --> [ModuleDetailPage completion tracking]
    |-- required by --> [Resume where left off]
    |-- required by --> [Prevent seek-ahead compliance]

[Mobile-responsive controls]
    |-- enhanced by --> [Touch gesture controls]

[Error recovery]
    |-- enhanced by --> [Loading state / spinner]

[Resume where left off]
    |-- requires --> [Video progress callback API]
    |-- requires --> [Persistent storage (localStorage or server)]

[Closed captions]
    |-- requires --> [WebVTT tracks in HLS manifest or <track> element]
    |-- requires --> [Caption toggle UI in controls]

[Offline playback]
    |-- requires --> [Service Worker (existing PWA)]
    |-- conflicts with --> [Adaptive bitrate streaming] (must pick single quality for cache)
```

### Dependency Notes

- **Video progress callback API requires HLS.js initialization:** The callbacks (`onProgress`, `onPlay`, `onPause`, `onEnded`) must fire from the HLS-managed video element's native events. This is the critical integration bridge between the new player and `ModuleDetailPage.tsx`.
- **Quality selection requires HLS.js:** Manual quality override uses `hls.currentLevel` to pin a specific rendition. Without HLS.js (plain MP4), quality selection is meaningless — hide it.
- **Resume where left off requires progress callbacks:** Must know `currentTime` to persist it. Also requires a storage mechanism (localStorage for MVP).
- **Prevent seek-ahead requires progress tracking:** Must track the "high water mark" of the furthest point watched. Uses the same progress callback infrastructure.
- **Touch gestures enhance mobile controls:** Touch gestures are a layer on top of responsive controls, not a replacement. Build responsive controls first, then add gestures.
- **Offline playback conflicts with ABR:** Cannot cache all quality levels. Must pre-select a single quality (e.g., 720p) or cache a separate MP4 rendition. This is an architectural decision, not just a feature toggle.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to replace video.js without regression.

- [ ] HLS.js initialization with ABR — core streaming capability (already built in video-player/)
- [ ] Play/pause with center overlay button — primary interaction (already built)
- [ ] Seek timeline with buffer visualization — navigation and connection feedback (already built)
- [ ] Volume control with mute — audio management (already built)
- [ ] Fullscreen toggle — immersive viewing (already built)
- [ ] Quality selection dropdown — manual override for poor connections (already built)
- [ ] Keyboard shortcuts — accessibility baseline (already built)
- [ ] Error recovery for network/media errors — resilience on job sites (already built)
- [ ] Non-HLS (MP4) fallback — compatibility with existing mock data (already built)
- [ ] **Callback props (onProgress, onPlay, onPause, onEnded)** — integration with ModuleDetailPage (MUST BUILD)
- [ ] **Playback speed control** — expected by all training video users (MUST BUILD)
- [ ] **Loading spinner** — feedback during HLS initialization (MUST BUILD)
- [ ] **Touch event support on mobile** — make existing controls work on touch devices (MUST BUILD)

### Add After Validation (v1.x)

Features to add once core migration is complete and stable.

- [ ] Resume where left off (localStorage) — add when real training content arrives and users report losing progress
- [ ] Closed captions / subtitles — add when first captioned HLS content is produced
- [ ] Prevent seek-ahead for compliance — add when OSHA compliance tracking becomes a requirement
- [ ] Auto-pause on tab switch — add alongside compliance features
- [ ] Picture-in-Picture — add when multiple-content workflows emerge (video + form simultaneously)
- [ ] Touch gesture controls (double-tap skip, swipe seek) — add when mobile usage data confirms mobile-heavy user base

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Progress persistence across devices — requires real backend auth; deferred until mock layer is replaced
- [ ] Playback analytics / heatmap — requires event tracking infrastructure; deferred until scale warrants it
- [ ] Thumbnail preview on seek — requires server-side thumbnail generation in HLS pipeline
- [ ] Offline playback — requires Service Worker HLS caching strategy; complex, defer until field deployment confirms need

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Callback props (onProgress, onPlay, onPause, onEnded) | HIGH | LOW | P1 |
| Playback speed control | HIGH | LOW | P1 |
| Loading spinner | MEDIUM | LOW | P1 |
| Touch event support | HIGH | MEDIUM | P1 |
| Resume where left off | HIGH | MEDIUM | P2 |
| Closed captions / subtitles | HIGH | MEDIUM | P2 |
| Prevent seek-ahead | MEDIUM | MEDIUM | P2 |
| Auto-pause on tab switch | MEDIUM | LOW | P2 |
| Picture-in-Picture | LOW | LOW | P2 |
| Touch gestures (double-tap, swipe) | MEDIUM | MEDIUM | P2 |
| Progress persistence across devices | HIGH | HIGH | P3 |
| Playback analytics | MEDIUM | HIGH | P3 |
| Thumbnail preview on seek | LOW | HIGH | P3 |
| Offline playback | HIGH | HIGH | P3 |

**Priority key:**
- P1: Must have for migration launch (blocks video.js removal)
- P2: Should have, add after migration validated
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | SC Training (SafetyCulture) | Procore Learning | Our Approach |
|---------|---------------------------|-----------------|--------------|
| Video playback | Basic embedded player, mobile-responsive | Standard web player with OSHA content library | Custom HLS.js player with ABR, quality selection, and field-optimized controls |
| Mobile experience | Mobile-first microlearning, bite-sized (< 5 min) | Desktop-oriented, mobile-accessible | Mobile-responsive with touch support, auto-hiding controls |
| Adaptive quality | Unknown / CDN-managed | Unknown / CDN-managed | Explicit ABR with user-facing quality selector — transparency for workers on bad connections |
| Offline support | Downloadable modules (app-based) | Not available | Deferred (v2+), PWA infrastructure ready |
| Completion tracking | LMS-level course tracking | Certificate-based completion | Video-level progress callbacks integrated with quiz unlock system |
| Compliance features | Course page time restrictions to prevent skipping | OSHA safety qualified certifications | Prevent seek-ahead (v1.x), auto-pause on tab switch (v1.x) |
| Speed control | Standard video controls | Standard video controls | 0.5x - 2x with sensible defaults for training context |
| Captions | AI-generated, multilingual | English-focused | WebVTT via HLS manifest (v1.x), supports multilingual when content is produced |

## What Already Exists vs. What Must Be Built

### Already Built (in video-player/ directory)
- HLS.js initialization with ABR, Safari native fallback, MP4 fallback
- Play/pause with large center button and control bar button
- Seek timeline with drag, hover tooltip, buffer bar
- Volume control with mute toggle and expanding slider
- Quality selector dropdown from HLS manifest levels
- Fullscreen toggle with Fullscreen API
- Keyboard shortcuts (Space, M, F, Arrow keys)
- Auto-hide controls on play (3s mouse idle timeout)
- Error recovery for fatal network and media errors

### Must Build for Migration (P1 gaps)
1. **Callback props** — Add `onProgress`, `onPlay`, `onPause`, `onEnded` to VideoPlayer props. Wire to video element events. `onProgress` should emit percentage (0-100) matching the old API.
2. **Playback speed control** — Add speed selector UI (0.5x, 1x, 1.25x, 1.5x, 2x). Set `video.playbackRate`. Small complexity.
3. **Loading spinner** — Show during HLS manifest load and mid-playback rebuffering. Listen to `waiting` and `canplay` events on the video element.
4. **Touch events** — Current mouse-only handlers need `touchstart`/`touchmove`/`touchend` equivalents on timeline, volume, and play/pause. Or use pointer events for unified handling.

## Sources

- [HLS.js GitHub Repository](https://github.com/video-dev/hls.js) — HIGH confidence, primary library documentation
- [HLS Streaming Protocol Overview (Dacast)](https://www.dacast.com/blog/hls-streaming-protocol/) — MEDIUM confidence, general HLS feature landscape
- [9 Best HLS Streaming Players 2026 (Apptha)](https://www.apptha.com/blog/hls-video-players-for-streaming/) — MEDIUM confidence, competitive player analysis
- [Video Player UX Best Practices (Vidzflow)](https://www.vidzflow.com/blog/mastering-video-player-controls-ux-best-practices) — MEDIUM confidence, UX patterns
- [Video Player Accessibility (W3C WAI)](https://www.w3.org/WAI/media/av/player/) — HIGH confidence, WCAG accessibility requirements
- [SC Training Features (SafetyCulture)](https://training.safetyculture.com/features/) — MEDIUM confidence, competitor analysis
- [Top LMS for Construction Training 2026 (CypherLearning)](https://www.cypherlearning.com/blog/business/top-10-lmss-for-construction-and-industrial-training-in-2026) — MEDIUM confidence, market landscape
- [Safety Video Training Deployment on Construction Sites (DVI Group)](https://www.thedvigroup.com/video-production-blog/video-training-deployment-construction-sites/) — MEDIUM confidence, field deployment context
- [Video Speed Control Science (LearnWorlds)](https://www.learnworlds.com/new-feature-video-speed-control-science-behind/) — MEDIUM confidence, pedagogical rationale for speed control
- [Mobile Training for Deskless Workforce (Mindsmith)](https://www.mindsmith.ai/blog/mobile-training-for-the-deskless-workforce-empowering-frontline-employees-anytime-anywhere) — MEDIUM confidence, mobile field worker context

---
*Feature research for: Construction safety training video player (HLS.js migration)*
*Researched: 2026-02-25*
