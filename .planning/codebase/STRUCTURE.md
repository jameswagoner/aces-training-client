# Codebase Structure

**Analysis Date:** 2026-02-25

## Directory Layout

```
aces-training-client/
├── src/                           # Main application source
│   ├── pages/                     # Page-level components (routes)
│   ├── components/                # Reusable components
│   │   ├── ui/                    # shadcn/ui primitives
│   │   └── [Feature components]   # ModuleCard, VideoPlayer, etc.
│   ├── types/                     # TypeScript type definitions
│   ├── data/                      # Mock data and constants
│   ├── hooks/                     # Custom React hooks
│   ├── lib/                       # Utility functions
│   ├── utils/                     # Additional utilities
│   ├── assets/                    # Static assets (logos, images)
│   ├── App.tsx                    # Root app component with routing
│   ├── main.tsx                   # Application entry point
│   └── index.css                  # Global styles
├── video-player/                  # Standalone video player sub-app
│   ├── src/                       # Video player specific code
│   ├── package.json               # Sub-app dependencies
│   └── vite.config.ts             # Sub-app build config
├── public/                        # Static assets served as-is
│   ├── icons/                     # PWA icon sizes
│   ├── manifest.json              # PWA manifest
│   ├── favicon.png                # Browser favicon
│   └── placeholder.svg            # Generic placeholder
├── docs/                          # Documentation
├── .planning/                     # Project planning documents
│   └── codebase/                  # Generated analysis documents
├── package.json                   # Root dependencies
├── vite.config.ts                 # Build configuration
├── tsconfig.json                  # TypeScript base config
├── tailwind.config.ts             # Tailwind CSS configuration
├── index.html                     # HTML entry point
└── eslint.config.js              # ESLint configuration
```

## Directory Purposes

**src/pages/:**
- Purpose: Route-level page components, one per major route
- Contains: `DashboardPage.tsx`, `TrainingPage.tsx`, `ModuleDetailPage.tsx`, `LoginPage.tsx`, `ProfilePage.tsx`, `SafetyPage.tsx`, `NotFound.tsx`, `Index.tsx`
- Key files: `ModuleDetailPage.tsx` (largest, ~400+ lines, handles video/quiz/form display)
- Pattern: Each page imports `AppLayout` for consistency, manages local UI state

**src/components/:**
- Purpose: Reusable UI and feature components
- Contains: Layout components, feature-specific components, and UI primitives in `ui/` subdirectory
- Key files:
  - `AppLayout.tsx` - Wraps pages with sidebar/header/navigation
  - `ModuleCard.tsx` - Displays module summary cards
  - `ModuleForm.tsx` - Dynamic form renderer with photo upload (~350 lines)
  - `ModuleQuiz.tsx` - Quiz component with answer tracking (~280 lines)
  - `VideoPlayer.tsx` - video.js wrapper component
  - `DesktopSidebar.tsx` - Main navigation sidebar
  - `BottomNavigation.tsx` - Mobile bottom nav bar
- UI subdirectory: ~50 shadcn/ui primitive components

**src/components/ui/:**
- Purpose: Prebuilt accessible UI components from shadcn/ui
- Contains: Button, Card, Input, Select, Dialog, Tabs, Accordion, Avatar, Badge, etc.
- Generated: These are typically copied/generated components, not hand-written
- Pattern: Radix UI primitives + Tailwind styling

**src/types/:**
- Purpose: TypeScript type definitions for domain models
- Key files: `training.ts` (single file with all types)
- Contains:
  - `TrainingModule` - Core training module entity
  - `UserProfile` - User information
  - `Certificate` - Training completion certificate
  - `FormDefinition` - Dynamic form schema
  - `QuizQuestion` - Quiz question structure
  - Enums: `ModuleStatus` ('pending', 'in_progress', 'complete', 'overdue'), `ContentType` ('video', 'pdf', 'form')

**src/data/:**
- Purpose: Mock data provider and constants
- Key files: `mockData.ts` (~300+ lines)
- Contains: `mockUser` (UserProfile), `mockModules` (TrainingModule[]), `mockCertificates` (Certificate[])
- Usage: Imported directly by pages/components for display data
- Note: This is temporary; will be replaced by API calls

**src/hooks/:**
- Purpose: Custom React hooks for reusable logic
- Key files:
  - `use-mobile.tsx` - Responsive breakpoint detection hook
  - `use-toast.ts` - Toast notification hook (from shadcn/ui)
- Pattern: Hooks are minimal, most logic currently inline in components

**src/lib/:**
- Purpose: Shared utility functions
- Key files: `utils.ts` (6 lines, exports `cn` function)
- Exports: `cn()` - Combines class names using clsx and twMerge for Tailwind merging

**src/assets/:**
- Purpose: Static image assets
- Contains: Logo files in multiple formats (full, icon) and colors (black, white, color)
- Files: `logo_full_color.png`, `logo_icon_color.png`, `logo_full_black.png`, etc.
- Usage: Imported in components for branding

**src/utils/:**
- Purpose: Additional utility functions (less organized than lib)
- Status: Directory exists but appears minimal/empty in current codebase

**public/:**
- Purpose: Static files served directly by web server
- Icons/: PWA icon files in multiple sizes (72x72 to 512x512)
- manifest.json: PWA configuration defining app name, icons, theme colors
- favicon.png, favicon.ico: Browser tab icons
- robots.txt: SEO robot directives
- placeholder.svg: Generic placeholder image

**video-player/:**
- Purpose: Standalone video player sub-application
- Structure: Mirror of src/ with own `App.tsx`, `main.tsx`, components
- Separation: Separate from main training app, possibly for embedded player
- Key components: `VideoPlayer.tsx` (10KB+), `VideoTimeline.tsx`, `QualitySelector.tsx`, `VolumeControl.tsx`
- Use case: May be iframed or used as separate build output

## Key File Locations

**Entry Points:**
- `src/main.tsx` - React app mount point, loads App.tsx
- `src/App.tsx` - Root component, QueryClient setup, Router configuration
- `index.html` - HTML template with root div and script src

**Configuration:**
- `vite.config.ts` - Build configuration, path alias for `@/`
- `tsconfig.json` - TypeScript compiler options, path mappings
- `tailwind.config.ts` - Tailwind theme customization, color variables
- `eslint.config.js` - Linting rules
- `postcss.config.js` - PostCSS plugins for Tailwind

**Core Logic:**
- `src/pages/` - Route implementations
- `src/components/ModuleForm.tsx` - Complex form rendering with sections
- `src/components/ModuleQuiz.tsx` - Quiz state machine
- `src/components/VideoPlayer.tsx` - Video.js integration
- `src/data/mockData.ts` - Data provider

**Testing:**
- No test files present in current structure
- No `*.test.ts`, `*.spec.ts` files found

## Naming Conventions

**Files:**
- Pages: `[PascalCase]Page.tsx` (e.g., `DashboardPage.tsx`, `ModuleDetailPage.tsx`)
- Components: `[PascalCase].tsx` (e.g., `AppLayout.tsx`, `ModuleCard.tsx`)
- UI primitives: `[lowercase-kebab].tsx` (e.g., `alert-dialog.tsx`, `scroll-area.tsx`)
- Utilities: `[camelCase].ts` (e.g., `mockData.ts`, `use-mobile.tsx`)
- Hooks: `use-[kebab].tsx` (React hook naming convention, e.g., `use-mobile.tsx`, `use-toast.ts`)

**Directories:**
- Plural nouns for collections: `pages/`, `components/`, `types/`, `hooks/`, `utils/`, `assets/`
- Semantic names: `data/`, `lib/`

**Variables & Functions:**
- Components: PascalCase (React convention)
- Functions: camelCase (e.g., `handleSelect`, `updateField`, `groupFieldsIntoSections`)
- Constants: camelCase (e.g., `mockUser`, `mockModules`)
- Hooks: camelCase with `use` prefix (e.g., `useState`, custom hooks follow same pattern)

**Type Names:**
- Interfaces: PascalCase with suffix (e.g., `TrainingModule`, `ModuleCardProps`, `AppLayoutProps`)
- Type unions: PascalCase (e.g., `ModuleStatus`, `ContentType`)
- Enums: Not used; unions preferred

## Where to Add New Code

**New Page/Route:**
1. Create component in `src/pages/[RouteName]Page.tsx`
2. Import `AppLayout` from `@/components/AppLayout`
3. Add route to `src/App.tsx` Routes
4. Add navigation link to `src/components/DesktopSidebar.tsx` navItems array if needed

**New Feature Component:**
1. Create in `src/components/[ComponentName].tsx`
2. Define props interface with suffix `Props` (e.g., `ModuleFormProps`)
3. Export as named export
4. Import in consuming page/component using `@/` alias

**New UI Component:**
1. Usually copied from shadcn/ui via CLI
2. Place in `src/components/ui/[component-name].tsx`
3. Import from `@/components/ui/[component-name]`

**New Type Definition:**
1. Add to `src/types/training.ts` (unless creating new type domain)
2. Export named interface/type
3. Import where needed with `import type { TypeName } from '@/types/training'`

**New Utility Function:**
1. If general purpose: add to `src/lib/utils.ts`
2. If domain-specific: create `src/lib/[domain].ts`
3. Export and import using `@/lib/[file]`

**New Hook:**
1. Create as `src/hooks/use-[feature].ts` or `.tsx`
2. Export default or named export
3. Import in components with `import { useFeature } from '@/hooks/use-feature'`

**New Data/Constants:**
1. Add to `src/data/mockData.ts` for mock data
2. Or create `src/data/[domain].ts` for domain-specific constants
3. Import by name where needed

## Special Directories

**node_modules/:**
- Purpose: NPM dependency packages
- Generated: Yes, auto-created by npm install
- Committed: No, excluded via .gitignore

**.planning/codebase/:**
- Purpose: Generated analysis documents (this file)
- Generated: Yes, by GSD mapping tools
- Committed: Yes, committed to track analysis over time

**dist/ (after build):**
- Purpose: Production build output
- Generated: Yes, created by `npm run build`
- Committed: No, excluded via .gitignore

---

*Structure analysis: 2026-02-25*
