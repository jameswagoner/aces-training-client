# Phase 1: Foundation Setup - Research

**Researched:** 2026-02-25
**Domain:** Dependency installation, CSS custom properties, Tailwind configuration
**Confidence:** HIGH

## Summary

Phase 1 is purely mechanical infrastructure work: install hls.js, copy CSS custom properties, and extend the Tailwind config. All three tasks involve taking known, working configuration from the `video-player/` prototype and merging it into the main app's existing configuration files.

The main app currently uses Tailwind 3.4.17, Vite 5.4.19, and TypeScript 5.8.3. The `video-player/` prototype uses the same Tailwind version with hls.js ^1.6.15 (current latest: 1.6.15). hls.js ships its own TypeScript type definitions at `./dist/hls.d.ts` -- no separate `@types/hls.js` package is needed. The current build succeeds and produces a working bundle.

**Primary recommendation:** Install hls.js, add the five `--player-*` CSS variables plus utility classes to `src/index.css`, and add the `player` color block to `tailwind.config.ts`. Verify with `npm run build`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- No gray areas -- this is purely mechanical: install dependency, copy CSS tokens, extend Tailwind config
- Keep video.js in place during this phase (removed in Phase 5)
- Use same hls.js version as video-player (`^1.6.15`)

### Claude's Discretion
None -- CONTEXT.md noted no gray areas for this infrastructure phase.

### Deferred Ideas (OUT OF SCOPE)
None listed.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FOUN-01 | HLS.js dependency installed in main app package.json | hls.js 1.6.15 is the current latest on npm. Ships own TypeScript types. Single `npm install hls.js@^1.6.15` command. |
| FOUN-02 | Video player CSS tokens (--player-* variables) merged into main app's index.css | Five CSS variables identified in video-player/src/index.css plus component/utility layer classes. Must be added to :root block and as @layer rules. |
| FOUN-03 | Tailwind player color entries added to tailwind.config.ts | Five-entry `player` color block identified in video-player/tailwind.config.ts. Follows same `hsl(var(--name))` pattern used by existing color tokens. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| hls.js | ^1.6.15 | HLS adaptive bitrate streaming client | Industry standard for browser HLS playback; used by the video-player prototype |

### Supporting
No supporting libraries needed for Phase 1. This phase only installs hls.js and configures CSS/Tailwind.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| hls.js | video.js with HLS plugin | Already decided against -- video.js is being replaced. User decision is locked. |

**Installation:**
```bash
npm install hls.js@^1.6.15
```

## Architecture Patterns

### CSS Variable Pattern (Existing in Main App)
The main app uses the shadcn/ui HSL variable convention. CSS custom properties store raw HSL values without the `hsl()` wrapper:

```css
/* In :root */
--primary: 25 95% 50%;
```

Tailwind config references them with the `hsl()` wrapper:
```typescript
primary: {
  DEFAULT: "hsl(var(--primary))",
}
```

The player tokens follow the same pattern:
```css
/* In :root */
--player-bg: 220 20% 8%;
--player-progress: 25 95% 53%;
```

```typescript
player: {
  bg: "hsl(var(--player-bg))",
  progress: "hsl(var(--player-progress))",
}
```

### Player CSS Layers (Source: video-player/src/index.css)
The prototype defines player-specific utility classes across two Tailwind layers:

**@layer components** -- reusable player UI classes:
- `player-control-btn` -- flex centered, 40x40px, rounded, white text with hover states
- `player-slider-track` -- h-1 track using `--player-track` color
- `player-slider-buffer` -- absolute buffer bar using `--player-buffer` color
- `player-slider-progress` -- absolute progress bar using primary color
- `player-slider-thumb` -- draggable thumb, hidden by default, shown on group-hover

**@layer utilities** -- single-purpose player helpers:
- `player-gradient-overlay` -- bottom-to-top gradient using `--player-bg` for controls backdrop

### Where to Place Player Tokens in index.css

Add CSS variables inside the existing `:root` block (after line 81, before the closing `}`). Add `@layer components` and `@layer utilities` blocks after the existing ones (around lines 145-174). This keeps all player styles together and does not conflict with existing Video.js styles which will be removed in Phase 5.

### Anti-Patterns to Avoid
- **Duplicating :root blocks:** Add player variables inside the EXISTING `:root` block, not a new one. Multiple `:root` blocks work but reduce readability.
- **Removing Video.js styles prematurely:** Phase 5 handles cleanup. Leave the `.video-js` CSS block intact.
- **Using @import for player styles:** Don't create a separate CSS file. The main app's index.css is the single source of CSS variables.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HLS playback | Custom MSE integration | hls.js | Handles ABR, error recovery, codec negotiation, buffer management |
| CSS variable patterns | New naming scheme | Existing `--token-name: H S% L%` convention | Consistency with shadcn/ui design system already in use |
| Tailwind color integration | Raw HSL in class names | `hsl(var(--player-name))` in Tailwind config | Enables Tailwind utility classes like `bg-player-bg` |

**Key insight:** Phase 1 is entirely about copying and integrating existing, tested configuration. There is nothing to invent.

## Common Pitfalls

### Pitfall 1: Alpha Channel in --player-controls-bg
**What goes wrong:** The `--player-controls-bg` variable includes an alpha channel: `220 20% 8% / 0.85`. When wrapped with `hsl()` in Tailwind config as `hsl(var(--player-controls-bg))`, it produces `hsl(220 20% 8% / 0.85)` which is valid CSS.
**Why it matters:** Tailwind's opacity modifier (e.g., `bg-player-controls/50`) will NOT work correctly because Tailwind tries to inject its own alpha channel, but the variable already contains one. The resulting CSS would be malformed.
**How to avoid:** Do not use Tailwind opacity modifiers (e.g., `/50`, `/75`) with `bg-player-controls`. The alpha is baked into the variable. This matches the prototype's usage.
**Warning signs:** Build succeeds but element appears fully opaque or fully transparent at runtime.

### Pitfall 2: Forgetting the @layer Declarations
**What goes wrong:** Player utility classes (`.player-control-btn`, `.player-slider-*`, `.player-gradient-overlay`) are added to index.css without `@layer components` / `@layer utilities` wrappers.
**Why it matters:** Without `@layer`, the classes will have higher specificity than Tailwind utilities, breaking the expected cascade. An `@apply` inside a non-layer rule also behaves differently.
**How to avoid:** Wrap component classes in `@layer components {}` and utility classes in `@layer utilities {}`, exactly as in the source file.
**Warning signs:** Player styles override Tailwind utility classes unexpectedly.

### Pitfall 3: npm Install Breaks Existing Lock File
**What goes wrong:** Running `npm install hls.js` modifies `package-lock.json` with unexpected changes, or conflicts with the existing `bun.lockb`.
**Why it matters:** Lock file inconsistencies can cause CI failures or teammate install issues.
**How to avoid:** Use `npm install hls.js@^1.6.15` (npm, not bun) to stay consistent with the existing `package-lock.json`. The `bun.lockb` file is secondary.
**Warning signs:** Large diff in `package-lock.json` beyond just the hls.js entry.

### Pitfall 4: Placing Player Variables in Wrong CSS Specificity Scope
**What goes wrong:** Player CSS variables are placed in a new `:root` block or inside a `.dark` selector.
**Why it matters:** The main app does not use dark mode for these player tokens. Adding them to the wrong scope means they won't resolve when referenced.
**How to avoid:** Add all five `--player-*` variables to the existing `:root` block that already contains `--primary`, `--background`, etc.
**Warning signs:** Tailwind classes compile but the colors render as default/fallback at runtime.

## Code Examples

Verified patterns from the source files:

### CSS Variables to Add (Source: video-player/src/index.css lines 56-60)
```css
/* Add inside existing :root block in src/index.css */

/* Video Player */
--player-bg: 220 20% 8%;
--player-controls-bg: 220 20% 8% / 0.85;
--player-progress: 25 95% 53%;
--player-buffer: 220 14% 40%;
--player-track: 220 14% 25%;
```

### Component Layer Classes to Add (Source: video-player/src/index.css lines 139-163)
```css
/* Add as new @layer components block in src/index.css */
@layer components {
  .player-control-btn {
    @apply flex items-center justify-center w-10 h-10 rounded-lg text-white/90
           hover:text-white hover:bg-white/10 transition-all duration-200
           focus:outline-none focus:ring-2 focus:ring-primary/50;
  }

  .player-slider-track {
    @apply h-1 rounded-full bg-[hsl(var(--player-track))] cursor-pointer;
  }

  .player-slider-buffer {
    @apply absolute h-full rounded-full bg-[hsl(var(--player-buffer))];
  }

  .player-slider-progress {
    @apply absolute h-full rounded-full bg-primary;
  }

  .player-slider-thumb {
    @apply absolute w-3.5 h-3.5 -mt-[5px] rounded-full bg-white shadow-md
           opacity-0 group-hover:opacity-100 transition-opacity duration-200
           cursor-grab active:cursor-grabbing;
  }
}
```

### Utility Layer Classes to Add (Source: video-player/src/index.css lines 165-174)
```css
/* Add as new @layer utilities block in src/index.css */
@layer utilities {
  .player-gradient-overlay {
    background: linear-gradient(
      to top,
      hsl(var(--player-bg)) 0%,
      hsl(var(--player-bg) / 0.7) 30%,
      transparent 100%
    );
  }
}
```

### Tailwind Config Addition (Source: video-player/tailwind.config.ts lines 75-81)
```typescript
// Add inside theme.extend.colors in tailwind.config.ts
player: {
  bg: "hsl(var(--player-bg))",
  controls: "hsl(var(--player-controls-bg))",
  progress: "hsl(var(--player-progress))",
  buffer: "hsl(var(--player-buffer))",
  track: "hsl(var(--player-track))",
},
```

### npm Install Command
```bash
npm install hls.js@^1.6.15
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| video.js with HLS plugin | hls.js direct integration | Project decision (2026-02-25) | Smaller bundle, more control, better TypeScript support |
| Separate @types packages | hls.js ships own .d.ts | hls.js 1.x | No need for @types/hls.js |
| CSS-in-JS for player themes | CSS custom properties + Tailwind | Standard shadcn/ui pattern | Consistent with rest of app |

**Deprecated/outdated:**
- `@types/hls.js`: Not needed. hls.js ships TypeScript types since 1.x.
- video.js: Being replaced but must stay in place until Phase 5.

## Open Questions

1. **bun.lockb synchronization**
   - What we know: Both `package-lock.json` (npm) and `bun.lockb` (bun) exist in the repo. CLAUDE.md says npm is primary.
   - What's unclear: Whether `bun.lockb` should be updated after `npm install`.
   - Recommendation: Use `npm install` only. If bun lockfile becomes stale, it's a minor concern -- npm is the primary package manager per project docs.

## Sources

### Primary (HIGH confidence)
- **video-player/src/index.css** -- Exact CSS variables and layer classes to copy (lines 56-60, 139-174)
- **video-player/tailwind.config.ts** -- Exact Tailwind player color config (lines 75-81)
- **video-player/package.json** -- Source hls.js version `^1.6.15` (line 50)
- **src/index.css** -- Main app's existing CSS structure, :root block, layer declarations
- **tailwind.config.ts** -- Main app's existing Tailwind color configuration
- **package.json** -- Main app's current dependencies (no hls.js, has video.js)
- **npm registry** -- hls.js@1.6.15 confirmed as current latest; ships own TypeScript types at `./dist/hls.d.ts`

### Secondary (MEDIUM confidence)
- [hls.js on npm](https://www.npmjs.com/package/hls.js) -- Package metadata, version verification
- [hls.js GitHub releases](https://github.com/video-dev/hls.js/releases) -- Release history

### Tertiary (LOW confidence)
- None. All findings verified against source files and npm registry.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- hls.js version pinned by user decision, verified on npm
- Architecture: HIGH -- All source patterns verified against actual source files in the repo
- Pitfalls: HIGH -- Identified from direct analysis of CSS variable patterns and Tailwind behavior

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable infrastructure, nothing fast-moving)
