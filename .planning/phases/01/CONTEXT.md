# Phase 1: Foundation Setup — Context

## Phase Goal
The main app is build-ready for HLS.js player components — all dependencies installed, CSS tokens resolved, Tailwind config extended.

## Requirements
- FOUN-01: HLS.js dependency installed in main app package.json
- FOUN-02: Video player CSS tokens (--player-* variables) merged into main app's index.css
- FOUN-03: Tailwind player color entries added to tailwind.config.ts

## Gap Analysis

### FOUN-01: HLS.js Dependency
- **Current**: Main app has `video.js` but NOT `hls.js`
- **Source**: video-player/package.json has `"hls.js": "^1.6.15"`
- **Action**: Add `hls.js` to main app package.json dependencies

### FOUN-02: CSS Tokens
- **Current**: Main app index.css has NO `--player-*` variables
- **Source**: video-player/src/index.css defines 5 player CSS variables:
  - `--player-bg: 220 20% 8%`
  - `--player-controls-bg: 220 20% 8% / 0.85`
  - `--player-progress: 25 95% 53%`
  - `--player-buffer: 220 14% 40%`
  - `--player-track: 220 14% 25%`
- **Source also has**: `@layer components` with player utility classes (player-control-btn, player-slider-track, player-slider-buffer, player-slider-progress, player-slider-thumb) and `@layer utilities` with player-gradient-overlay
- **Action**: Add --player-* variables to :root block and player utility classes/utilities to index.css

### FOUN-03: Tailwind Config
- **Current**: Main app tailwind.config.ts has NO `player` color entries
- **Source**: video-player/tailwind.config.ts defines:
  ```
  player: {
    bg: "hsl(var(--player-bg))",
    controls: "hsl(var(--player-controls-bg))",
    progress: "hsl(var(--player-progress))",
    buffer: "hsl(var(--player-buffer))",
    track: "hsl(var(--player-track))",
  }
  ```
- **Action**: Add player color entries to main app's tailwind.config.ts colors

## Decisions
- No gray areas — this is purely mechanical: install dependency, copy CSS tokens, extend Tailwind config
- Keep video.js in place during this phase (removed in Phase 5)
- Use same hls.js version as video-player (`^1.6.15`)

---
*Created: 2026-02-25 (auto mode — no gray areas for infrastructure phase)*
