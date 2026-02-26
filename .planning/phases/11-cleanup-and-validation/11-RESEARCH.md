# Phase 11: Cleanup and Validation - Research

**Researched:** 2026-02-25
**Domain:** Mock data removal, type alignment, build validation
**Confidence:** HIGH

## Summary

Phase 11 is the final phase of v2.0 API Integration. Its sole purpose is to remove all mock data artifacts from the codebase, align UI types with API shapes, and verify the app builds cleanly as a fully API-backed application. Phases 6-10 have already migrated all pages away from mock data: every page component now uses React Query hooks backed by the API client, and zero files in `src/` currently import from `mockData.ts`.

The research reveals this is a well-scoped, low-risk phase. The mock data file (`src/data/mockData.ts`) is already completely orphaned -- no file imports it. The primary work involves: (1) deleting the file and its parent directory, (2) removing mock-specific fields from UI types (`isDownloaded`, `correctAnswer`, `videoUrl`/`pdfUrl` on TrainingModule, `submission` on FormDefinition), (3) updating the one component that references a removed field (`ModuleCard.tsx` uses `isDownloaded`), and (4) verifying the build and lint pass cleanly.

**Primary recommendation:** Delete `src/data/mockData.ts` and `src/data/` directory, remove mock-specific fields from `src/types/training.ts`, update `ModuleCard.tsx` and `src/lib/transformers.ts` to match, and run `npm run build` to confirm zero errors.

## Standard Stack

### Core

No new libraries required. This phase is exclusively about removal and cleanup.

| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| TypeScript | (project version) | Type checking after field removal | Catches broken references at compile time |
| Vite | 5.4.x | Build validation | `vite build` is the project's production build command |
| ESLint | (project version) | Lint validation | Catches unused imports after cleanup |

### Supporting

None needed.

### Alternatives Considered

None -- this phase is a removal operation, not a feature addition.

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure

After cleanup, the `src/data/` directory should not exist:

```
src/
├── assets/          # Static assets
├── components/      # UI components
├── contexts/        # React contexts (AuthContext)
├── hooks/           # React Query hooks (API-backed)
├── lib/             # Utilities, API client, transformers, query keys
├── pages/           # Route page components
├── types/           # api.ts (API shapes) + training.ts (UI shapes)
└── utils/           # Currently empty -- candidate for removal
```

### Pattern 1: Type Field Removal

**What:** Remove fields from UI types that no longer have a data source (mock-specific fields).
**When to use:** When a field was only populated by mock data and no API endpoint provides it.
**Example:**

```typescript
// BEFORE (mock-era)
export interface TrainingModule {
  id: string;
  // ... other fields ...
  isDownloaded?: boolean;   // No API equivalent -- mock-only
  videoUrl?: string;         // Never accessed from type -- signed URLs come from hook
  pdfUrl?: string;           // Never accessed from type -- signed URLs come from hook
}

// AFTER (API-aligned)
export interface TrainingModule {
  id: string;
  // ... other fields ...
  // isDownloaded removed -- no API source
  // videoUrl removed -- signed URLs fetched via useSignedUrl hook
  // pdfUrl removed -- signed URLs fetched via useSignedUrl hook
}
```

### Pattern 2: Transformer Alignment

**What:** Remove transformer lines that set removed fields.
**When to use:** After removing fields from UI types.
**Example:**

```typescript
// BEFORE
export function transformModuleDetail(detail: ApiModuleDetail): TrainingModule {
  return {
    // ...
    videoUrl: undefined, // populated from signed URL fetch
    pdfUrl: undefined,   // populated from signed URL fetch
  };
}

// AFTER
export function transformModuleDetail(detail: ApiModuleDetail): TrainingModule {
  return {
    // ... videoUrl and pdfUrl lines removed
  };
}
```

### Pattern 3: Component Cleanup After Type Removal

**What:** Remove JSX that references deleted type fields, and clean up unused imports.
**When to use:** When a component references a field that no longer exists on the type.
**Example:**

```typescript
// ModuleCard.tsx BEFORE
import { Clock, Download, CheckCircle2, AlertCircle, PlayCircle, FileText, ClipboardList } from 'lucide-react';
// ...
{module.isDownloaded && (
  <Download className="w-4 h-4 text-success flex-shrink-0" />
)}

// ModuleCard.tsx AFTER
import { Clock, CheckCircle2, AlertCircle, PlayCircle, FileText, ClipboardList } from 'lucide-react';
// ... Download import removed, isDownloaded JSX block removed
```

### Anti-Patterns to Avoid

- **Leaving dead fields "just in case":** If the API does not provide a field and no component reads it, remove it. Phantom fields confuse future developers.
- **Keeping the `src/data/` directory empty:** If the only file was `mockData.ts`, delete the directory entirely.
- **Skipping the build check:** The type system is the primary safety net. Always verify with `npm run build` after removals.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Finding orphan imports | Manual file-by-file search | `grep -r` / TypeScript compiler | Compiler catches all broken references automatically |
| Verifying build integrity | Manual page testing | `npm run build` (Vite + TypeScript) | Type checker validates all files in `src/` |

**Key insight:** TypeScript strict compilation (`noEmit`) is the ultimate validation tool for this phase. If the build passes with zero errors after removing mock data and mock-specific type fields, the cleanup is verified.

## Common Pitfalls

### Pitfall 1: Removing a Type Field That's Still Referenced

**What goes wrong:** Deleting `isDownloaded` from `TrainingModule` breaks `ModuleCard.tsx` at compile time.
**Why it happens:** Fields removed from types must also be removed from all component references.
**How to avoid:** After removing a field from a type, run `npm run build` immediately. Fix all TypeScript errors before proceeding to the next field.
**Warning signs:** TypeScript error: `Property 'isDownloaded' does not exist on type 'TrainingModule'`.

### Pitfall 2: Forgetting Transformer Cleanup

**What goes wrong:** `transformModuleDetail` still sets `videoUrl: undefined` after the field is removed from the type. With `strict: false`, this may not error but creates dead code.
**Why it happens:** Transformers and types are in separate files.
**How to avoid:** For every field removed from a type, search transformers for that field name.
**Warning signs:** Extra properties being set in transformer return objects.

### Pitfall 3: Leaving the Empty Directory

**What goes wrong:** `src/data/` exists but is empty, confusing future developers about whether data files belong there.
**Why it happens:** `git rm` removes the file but Git doesn't track empty directories.
**How to avoid:** After deleting `mockData.ts`, delete the `src/data/` directory itself.
**Warning signs:** `ls src/data/` returns an empty directory.

### Pitfall 4: noImplicitAny and strictNullChecks Are Disabled

**What goes wrong:** With `strict: false`, `noImplicitAny: false`, and `strictNullChecks: false` in tsconfig, some type errors that would normally be caught are silently ignored.
**Why it happens:** The project uses relaxed TypeScript settings.
**How to avoid:** Rely on `npm run build` (which uses Vite/esbuild for bundling) AND `npx tsc --noEmit` for type checking. Both currently pass with zero errors. After cleanup, both must still pass.
**Warning signs:** Build succeeds but runtime errors appear on pages.

### Pitfall 5: QuizQuestion.correctAnswer Removal Side Effects

**What goes wrong:** Removing `correctAnswer` from `QuizQuestion` could break the `ModuleQuiz` component if it still references the field.
**Why it happens:** The field was used for client-side grading in v1.0 but server-side grading replaced it.
**How to avoid:** Grep for `correctAnswer` usage in components. Current grep shows NO component or page references it -- only the type definition, transformer (sets to -1), and mockData.
**Warning signs:** TypeScript errors in `ModuleQuiz.tsx` after removal.

## Code Examples

### Deleting Mock Data File and Directory

```bash
# Delete the file
rm src/data/mockData.ts

# Delete the now-empty directory
rmdir src/data/
```

### Fields to Remove from TrainingModule (src/types/training.ts)

```typescript
// Remove these fields:
isDownloaded?: boolean;   // Line 43 -- no API equivalent, only used in ModuleCard with mock data
videoUrl?: string;         // Line 45 -- never accessed from module object, signed URLs via hook
pdfUrl?: string;           // Line 46 -- never accessed from module object, signed URLs via hook
```

### Fields to Remove from QuizQuestion (src/types/training.ts)

```typescript
// Remove this field:
correctAnswer: number;     // Line 30 -- server-side grading, transformer sets to -1 sentinel
```

### Fields to Consider for FormDefinition (src/types/training.ts)

```typescript
// Consider removing or typing more strictly:
submission: any | null;    // Line 23 -- always null, never accessed, causes lint error (@typescript-eslint/no-explicit-any)
```

### Transformer Lines to Remove (src/lib/transformers.ts)

```typescript
// In transformModuleDetail: remove lines 67-68
videoUrl: undefined,
pdfUrl: undefined,

// In transformQuizQuestion: remove line 89
correctAnswer: -1,
```

### ModuleCard.tsx Cleanup

```typescript
// Remove from import (line 1): Download
// Remove JSX block (lines 74-76):
// {module.isDownloaded && (
//   <Download className="w-4 h-4 text-success flex-shrink-0" />
// )}
```

### Build Verification

```bash
# TypeScript type check
npx tsc --noEmit

# Production build
npm run build

# Lint check
npm run lint
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side quiz grading (`correctAnswer`) | Server-side grading via API | Phase 8 | `correctAnswer` field is dead code |
| Direct `videoUrl`/`pdfUrl` on module | Signed URLs via `useSignedUrl` hook | Phase 8 | Fields on TrainingModule are dead code |
| Mock data imports in pages | React Query hooks | Phases 6-10 | `mockData.ts` is orphaned |
| `isDownloaded` flag for offline support | No offline support in v2.0 | Phase 6 decision | Field has no data source |

**Deprecated/outdated:**
- `src/data/mockData.ts`: Completely orphaned, zero imports
- `isDownloaded` on TrainingModule: No API equivalent, offline support is v3 scope
- `correctAnswer` on QuizQuestion: Server-side grading replaced client-side
- `submission` on FormDefinition: Always null, never accessed

## Current State Inventory

### What Must Change

| Item | File | Action | Risk |
|------|------|--------|------|
| `mockData.ts` | `src/data/mockData.ts` | Delete file | NONE -- zero imports |
| `src/data/` directory | `src/data/` | Delete directory | NONE -- only contained mockData.ts |
| `isDownloaded` field | `src/types/training.ts:43` | Remove field | LOW -- update ModuleCard.tsx |
| `isDownloaded` JSX | `src/components/ModuleCard.tsx:74-76` | Remove JSX block | LOW -- cosmetic only |
| `Download` import | `src/components/ModuleCard.tsx:1` | Remove from import | LOW -- unused after JSX removal |
| `videoUrl` field | `src/types/training.ts:45` | Remove field | NONE -- never accessed from module |
| `pdfUrl` field | `src/types/training.ts:46` | Remove field | NONE -- never accessed from module |
| `videoUrl` transformer line | `src/lib/transformers.ts:67` | Remove line | NONE -- sets undefined |
| `pdfUrl` transformer line | `src/lib/transformers.ts:68` | Remove line | NONE -- sets undefined |
| `correctAnswer` field | `src/types/training.ts:30` | Remove field | LOW -- verify no component usage |
| `correctAnswer` transformer | `src/lib/transformers.ts:89` | Remove line | NONE -- sets -1 sentinel |
| `submission` field | `src/types/training.ts:23` | Remove or re-type | LOW -- never accessed, causes lint error |
| `src/utils/` directory | `src/utils/` | Delete empty directory | NONE -- empty |

### What Must NOT Change

- All React Query hooks in `src/hooks/` -- already API-backed
- All page components in `src/pages/` -- already using hooks
- API types in `src/types/api.ts` -- correct as-is
- Transformers (except removing dead field mappings) -- correct as-is
- `src/lib/api-client.ts`, `auth.ts`, `query-keys.ts` -- correct as-is

### Verification Already Done

- `grep -r "mockData" src/` returns matches ONLY in `src/data/mockData.ts` itself
- `grep -r "from.*data" src/` returns zero import matches
- `npm run build` succeeds with zero errors
- `npx tsc --noEmit` succeeds with zero errors
- All pages import from `@/hooks/` not `@/data/`

## Open Questions

1. **Empty `src/utils/` directory**
   - What we know: The directory exists but is completely empty (no files)
   - What's unclear: Whether it was intentionally left for future use
   - Recommendation: Delete it as part of cleanup. It can be recreated if needed. The project uses `src/lib/` for utilities.

2. **`submission` field typing on FormDefinition**
   - What we know: Typed as `any | null`, always set to `null`, never accessed by any component, causes `@typescript-eslint/no-explicit-any` lint error
   - What's unclear: Whether the API will ever return a `submission` field on form definitions
   - Recommendation: Remove it entirely since it's dead code. If the API adds this later, it can be added to `ApiFormDefinition` and transformed appropriately.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CLEN-01 | mockData.ts deleted from src/data/ | File is completely orphaned (zero imports). Safe to `rm src/data/mockData.ts` and `rmdir src/data/`. Verified via grep: no file in src/ references it. |
| CLEN-02 | No file in src/ imports from mockData | ALREADY TRUE today. Grep for `import.*mock`, `from.*data/mock`, and `from.*@/data` all return zero matches outside mockData.ts itself. Deleting the file ensures it stays true. |
| CLEN-03 | All mock-specific type fields removed or updated to match API shapes | Five fields identified for removal: `isDownloaded` (no API source), `videoUrl`/`pdfUrl` (never accessed from type, signed URLs via hook), `correctAnswer` (server-side grading), `submission` (dead code). One component (`ModuleCard.tsx`) references `isDownloaded` and needs update. Two transformer lines need removal. |
| CLEN-04 | App builds successfully with zero TypeScript errors after mock removal | Build currently passes. After field removals, `ModuleCard.tsx` (remove isDownloaded JSX + Download import) and `transformers.ts` (remove dead field lines) must be updated. Then `npm run build` confirms zero errors. |
</phase_requirements>

## Sources

### Primary (HIGH confidence)

- **Codebase grep analysis** -- verified zero imports from mockData.ts across all src/ files
- **`src/data/mockData.ts`** -- read and catalogued all exported mock data
- **`src/types/training.ts`** -- read and compared every field against API types and component usage
- **`src/types/api.ts`** -- read to identify which UI fields have API counterparts
- **`src/lib/transformers.ts`** -- read to identify dead field mappings
- **`src/components/ModuleCard.tsx`** -- read to confirm isDownloaded is the only mock-field UI reference
- **`npm run build`** -- executed, confirms zero TypeScript errors currently
- **`npx tsc --noEmit`** -- executed, confirms zero type errors currently
- **Page component headers** (DashboardPage, TrainingPage, SafetyPage, ProfilePage, ModuleDetailPage) -- all verified using React Query hooks, not mock data

### Secondary (MEDIUM confidence)

None needed -- all findings from direct codebase inspection.

### Tertiary (LOW confidence)

None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, purely deletion/cleanup
- Architecture: HIGH -- direct codebase inspection, every affected file identified
- Pitfalls: HIGH -- verified each field's usage via grep across entire src/

**Research date:** 2026-02-25
**Valid until:** Indefinite (codebase state, not library versions)
