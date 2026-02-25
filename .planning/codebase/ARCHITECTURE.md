# Architecture

**Analysis Date:** 2026-02-25

## Pattern Overview

**Overall:** Component-based single-page application (SPA) with page-level routing

**Key Characteristics:**
- React 18 with React Router v7 for client-side routing
- TanStack React Query for server state management
- Modular component architecture with UI library (shadcn/ui) foundation
- Mock data layer for training modules and user profiles
- Responsive design with mobile-first approach (Tailwind CSS)
- Framer Motion for animations and transitions
- PWA-enabled with Vite as build tool

## Layers

**Presentation Layer (Pages):**
- Purpose: Page-level components that represent distinct routes
- Location: `src/pages/`
- Contains: `DashboardPage.tsx`, `TrainingPage.tsx`, `ModuleDetailPage.tsx`, `ProfilePage.tsx`, `SafetyPage.tsx`, `LoginPage.tsx`
- Depends on: Components, hooks, data, types
- Used by: Router configuration in `App.tsx`
- Pattern: Each page imports `AppLayout` for consistent structure and uses local state with `useState`

**Component Layer:**
- Purpose: Reusable UI and feature components
- Location: `src/components/`
- Contains: Layout components (`AppLayout`, `Header`, `DesktopSidebar`, `BottomNavigation`), feature components (`ModuleCard`, `ModuleForm`, `ModuleQuiz`, `VideoPlayer`), and UI primitives in `src/components/ui/`
- Depends on: Types, utilities, icons (lucide-react), animations (framer-motion)
- Used by: Pages and other components
- Pattern: Functional components with props interfaces, composition over inheritance

**Data Layer:**
- Purpose: Mock data provider for training modules and user information
- Location: `src/data/mockData.ts`
- Contains: Mock user profile, training modules, certificates
- Depends on: Types
- Used by: Pages and components for display data
- Pattern: Exported constants, no API calls (currently mocked)

**Type System:**
- Purpose: TypeScript interfaces for type safety
- Location: `src/types/training.ts`
- Contains: `TrainingModule`, `UserProfile`, `Certificate`, `FormDefinition`, `QuizQuestion`, and form field types
- Depends on: Nothing (pure type definitions)
- Used by: All components and pages
- Pattern: Type definitions with optional fields using `?:` notation

**Utilities Layer:**
- Purpose: Shared helper functions
- Location: `src/lib/utils.ts`
- Contains: `cn()` function for combining Tailwind classes with clsx and twMerge
- Depends on: clsx, tailwind-merge
- Used by: Components for className management

**Style System:**
- Purpose: Global styles and Tailwind configuration
- Location: `src/index.css`, `tailwind.config.ts`
- Contains: CSS variables for theming (colors, spacing), Tailwind customization
- Pattern: CSS custom properties (HSL format) for dynamic theming

## Data Flow

**Module Display Flow:**

1. Page component (e.g., `DashboardPage`, `TrainingPage`) mounts
2. Page imports mock data from `src/data/mockData.ts`
3. Page applies filtering/search logic to modules array using `useState`
4. Page renders `ModuleCard` components, passing module data as props
5. `ModuleCard` reads `TrainingModule` type and renders status-specific UI
6. User clicks card, triggering `onClick` callback
7. Navigation to `/module/:id` route using `useNavigate`

**Module Interaction Flow (Detail Page):**

1. `ModuleDetailPage` loads with `useParams()` to get module ID
2. Module lookup from mock data using ID
3. User selects content type:
   - **Video:** `VideoPlayer` component renders with video.js
   - **Quiz:** `ModuleQuiz` component with multi-step quiz state
   - **Form:** `ModuleForm` component with dynamic field rendering
4. Component manages local state (`isPlaying`, `showQuiz`, `showForm`)
5. On completion, callbacks trigger next step or return to training list

**Quiz Flow:**

1. `ModuleQuiz` receives questions array from module definition
2. State tracks: current question index, selected answer, answered status, correct count
3. User selects answer → `handleSelect` sets selectedAnswer
4. User confirms → `handleConfirm` marks as answered, increments correct count if right
5. Next button advances to next question or shows results
6. Results show pass/fail based on 80% threshold
7. `onComplete` callback passed to parent with score

**Form Flow:**

1. `ModuleForm` receives `FormDefinition` with field array
2. `groupFieldsIntoSections` organizes fields by section headers
3. Form state tracks: `formData` (field values), `photos` (image uploads)
4. User fills fields → `updateField` updates formData
5. Image upload → `handlePhotoUpload` converts to base64 and stores
6. Submit → validation checks required fields, calls `onComplete`

**State Management:**

- Client state: React `useState` hooks in page and feature components
- No global state manager (Redux, Zustand) currently in use
- React Query configured in `App.tsx` but not actively used for API calls
- Authentication state: Mocked (redirects to LoginPage on logout)

## Key Abstractions

**AppLayout Component:**
- Purpose: Provides consistent page structure with navigation
- Examples: Used by all pages except `LoginPage` and `NotFound`
- Pattern: Compound component with `children` prop, responsive layout
- Structure: `<DesktopSidebar>` (hidden on mobile) + mobile `<Header>` + main content + `<BottomNavigation>` (mobile only)

**ModuleCard Component:**
- Purpose: Represents a training module with visual status indicators
- Pattern: Maps module status to badge color, border color, and icons
- Interactive: Clickable card with optional `onClick` callback
- Status variants: `pending`, `in_progress`, `complete`, `overdue`

**VideoPlayer Component:**
- Purpose: Wraps video.js for consistent video playback
- Pattern: Ref-based initialization and cleanup
- API: Props for src, poster, and event callbacks (onProgress, onPlay, onPause, onEnded)
- Supports: Playback rates (0.5x to 2x), responsive sizing

**FormField Dynamic Rendering:**
- Purpose: Renders different input types from FormDefinition
- Pattern: Switch on `field.type` to render appropriate UI component
- Supported types: text, textarea, select, date, number, image, checkbox, toggle, radio, section

## Entry Points

**Application Root:**
- Location: `src/main.tsx`
- Triggers: Vite build process, loads on page load
- Responsibilities: Mount React app to DOM element with `createRoot`

**App Component:**
- Location: `src/App.tsx`
- Triggers: Loaded by main.tsx
- Responsibilities:
  - Configure QueryClientProvider (React Query)
  - Set up TooltipProvider (Radix UI)
  - Configure routing with React Router
  - Render Toaster and Sonner components for notifications

**Router Configuration:**
- Routes: `/` (Index → LoginPage), `/dashboard`, `/training`, `/module/:id`, `/safety`, `/profile`, `*` (NotFound)
- Protected: No auth guards currently (all routes accessible)
- Catch-all: `*` route renders NotFound page

## Error Handling

**Strategy:** Toast notifications for user feedback, graceful fallbacks for missing data

**Patterns:**
- Module not found: `ModuleDetailPage` shows "Module not found" message instead of crashing
- Form validation: Shows toast with missing required fields, prevents submission
- Quiz retry: User can restart quiz after failure
- Video playback: VideoPlayer degrades gracefully if src not provided

## Cross-Cutting Concerns

**Logging:** Not implemented; uses `console` implicitly in some event handlers

**Validation:**
- Form validation: Custom logic in `ModuleForm.handleSubmit()` checks required fields
- Image upload: Type checking (`file.type.startsWith('image/')`)

**Authentication:**
- Mocked with `LoginPage` component
- No actual auth tokens or session management
- Logout navigates back to index with toast notification
- All data mocked, no API integration

**Notifications:**
- Primary: Sonner toast library (`toast.success()`, `toast.error()`)
- Fallback: shadcn/ui Toaster component

**Icons:** Lucide React throughout for consistent icon system

**Animations:** Framer Motion for entrance animations on pages and staggered list animations

---

*Architecture analysis: 2026-02-25*
