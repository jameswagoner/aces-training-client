# Coding Conventions

**Analysis Date:** 2026-02-25

## Naming Patterns

**Files:**
- Components: PascalCase (e.g., `ModuleCard.tsx`, `IncidentReportForm.tsx`)
- Utilities: lowercase with hyphens (e.g., `use-mobile.tsx`)
- Pages: PascalCase with "Page" suffix (e.g., `DashboardPage.tsx`, `ModuleDetailPage.tsx`)
- Types: camelCase in files, but PascalCase for exported types (e.g., `training.ts` contains `ModuleStatus`, `TrainingModule`)

**Functions:**
- React components: PascalCase (e.g., `export function ModuleCard(...)`)
- Helper functions: camelCase (e.g., `handleSubmit`, `updateField`)
- Event handlers: prefix with "handle" (e.g., `handleStartTraining`, `handlePhotoUpload`)
- Hook functions: prefix with "use" (e.g., `useIsMobile`)
- State setters and updaters: camelCase (e.g., `toggleCheckboxOption`, `removePhoto`)

**Variables:**
- State variables: camelCase (e.g., `isPlaying`, `formData`, `photos`)
- Boolean state: prefix with "is", "has", "can", "should" (e.g., `isSubmitting`, `isAnswered`)
- Constants: uppercase with underscores (e.g., `MOBILE_BREAKPOINT`, `SIDEBAR_COOKIE_NAME`)
- Object/Config: camelCase (e.g., `statusConfig`, `severityLevels`)

**Types:**
- Interfaces: PascalCase with Props suffix for component props (e.g., `ModuleCardProps`, `ModuleQuizProps`)
- Type unions: PascalCase (e.g., `ModuleStatus`, `ContentType`)
- Exported types in type files: PascalCase (e.g., `FormField`, `TrainingModule`, `UserProfile`)

## Code Style

**Formatting:**
- Tool: No explicit formatter configured (no .prettierrc or prettier.config.js)
- Indentation: 2 spaces (observed throughout codebase)
- Line length: Flexible, no strict limit enforced
- Quotes: Single quotes for strings (e.g., `'Module not found'`)
- Semicolons: Present (JavaScript statements end with semicolons)

**Linting:**
- Tool: ESLint 9.32.0 with TypeScript support
- Config: `eslint.config.js` using flat config format
- Key rules:
  - `@typescript-eslint/no-unused-vars`: "off" (disabled, unused vars allowed)
  - `react-refresh/only-export-components`: "warn" (warns on non-component exports from component files)
  - `react-hooks/rules-of-hooks`: enforced from plugin
- Strict TypeScript: Disabled in `tsconfig.json` (`"strict": false`)
  - `noUnusedLocals`: off
  - `noUnusedParameters`: off
  - `noImplicitAny`: off
  - `strictNullChecks`: off

## Import Organization

**Order:**
1. React and external libraries (e.g., `import { useState } from 'react'`)
2. Third-party UI/component libraries (e.g., `import { motion, AnimatePresence } from 'framer-motion'`)
3. Icon imports (e.g., `import { Camera, X, CheckCircle2 } from 'lucide-react'`)
4. Local components and utilities using @ path alias (e.g., `import { Button } from '@/components/ui/button'`)
5. Local types (e.g., `import { TrainingModule } from '@/types/training'`)
6. Local utilities and services (e.g., `import { cn } from '@/lib/utils'`)
7. Local data/mocks (e.g., `import { mockUser, mockModules } from '@/data/mockData'`)

**Path Aliases:**
- `@/*` maps to `./src/*` (configured in tsconfig.json)
- Always use @ alias for internal imports, never relative paths
- Example: `import Button from '@/components/ui/button'` not `import Button from '../../components/ui/button'`

## Error Handling

**Patterns:**
- Context provider hooks throw descriptive errors when used outside provider: `throw new Error("useChart must be used within a <ChartContainer />")`
- Form submission validation returns early on validation failure, shows toast errors via `sonner` toast library
- Component-level error boundaries: Check for missing data, return fallback UI (e.g., "Module not found" message)
- Error logging: `console.error()` used sparingly, e.g., in NotFound page: `console.error("404 Error: User attempted to access non-existent route:", location.pathname)`
- Async operations: Manual state management with try/catch not used; instead state flags like `isSubmitting` indicate operation status

## Logging

**Framework:** `console` methods and `sonner` toast library for user notifications

**Patterns:**
- User feedback: Use `toast` from sonner library (e.g., `toast.success('Form submitted successfully!')`)
- Developer debugging: `console.error()` for significant errors (e.g., route not found)
- No structured logging framework; minimal console usage in general
- Messages are brief and user-friendly

## Comments

**When to Comment:**
- Explain complex logic or non-obvious choices (e.g., form field grouping logic)
- Clarify business rules or status configurations
- Mark sections in components (e.g., `{/* Top section: Icon + Title/Category */}`)

**JSDoc/TSDoc:**
- Not systematically used
- Component interfaces documented inline (e.g., `interface ModuleCardProps { module: TrainingModule; onClick?: () => void; }`)
- Function parameters documented via TypeScript types, not JSDoc comments

**Style:**
- Inline comments use `//` for single-line explanations
- Block comments use `/* */` for section markers within JSX
- Comments are kept concise and explanatory, not redundant with code

## Function Design

**Size:** No strict limit; functions range from 10-100+ lines based on complexity. Larger components use state management to keep logic readable.

**Parameters:**
- Component functions use object destructuring for props (e.g., `({ module, onClick }: ModuleCardProps)`)
- Event handlers use standard React event types (e.g., `e: React.ChangeEvent<HTMLInputElement>`)
- Custom functions accept typed parameters from types file when applicable

**Return Values:**
- Components return JSX elements
- Utility functions return specific types (e.g., `cn()` returns a string)
- State setters use updater functions when dependent on previous state (e.g., `setFormData((prev) => ({ ...prev, [fieldKey]: value }))`)

## Module Design

**Exports:**
- Components exported as named exports with `export function ComponentName(...)`
- Utilities exported as named exports (e.g., `export function cn(...)`)
- Pages default exported (e.g., `export default function DashboardPage()`)
- Type definitions exported at module level (e.g., `export type ModuleStatus = ...`)

**Barrel Files:**
- Not used; each component/utility imported directly from source file
- UI components in `src/components/ui/` imported individually

**File Structure:**
- Component logic, types, and JSX in single file
- Separate files for distinctly different concerns (e.g., hooks in `src/hooks/`, utilities in `src/lib/`)
- No index.ts barrel exports; direct path imports preferred

---

*Convention analysis: 2026-02-25*
