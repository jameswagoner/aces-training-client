# Technology Stack

**Analysis Date:** 2026-02-25

## Languages

**Primary:**
- TypeScript 5.8.3 - All source code and configuration
- CSS/Tailwind CSS 3.4.17 - Styling and utility classes
- HTML - Template structure via React/Vite

**Secondary:**
- JavaScript (ES2020 target) - Build configuration and tooling

## Runtime

**Environment:**
- Node.js 22.17.0 (currently installed)
- Browser environment (client-side only)

**Package Manager:**
- npm 11.5.2
- Lockfile: `package-lock.json` (present)

## Frameworks

**Core:**
- React 18.3.1 - UI framework and component library
- React Router DOM 7.13.0 - Client-side routing (main app), 6.30.1 (video-player sub-package)

**UI & Components:**
- shadcn/ui (Radix UI) - Comprehensive component library
  - @radix-ui packages (accordion, dialog, dropdown, select, tabs, etc.) - ~20+ component primitives
- Lucide React 0.462.0 - Icon library
- next-themes 0.3.0 - Dark mode theming support

**State Management & Data Fetching:**
- TanStack React Query 5.83.0 - Server state management and async operations
- React Hook Form 7.61.1 - Form state management
- @hookform/resolvers 3.10.0 - Form validation adapters

**Styling:**
- Tailwind CSS 3.4.17 - Utility-first CSS framework
- autoprefixer 10.4.21 - CSS vendor prefixing
- postcss 8.5.6 - CSS transformation
- class-variance-authority 0.7.1 - Component styling patterns
- tailwind-merge 2.6.0 - Merge conflicting Tailwind classes
- tailwindcss-animate 1.0.7 - Animation utilities

**Animation & Motion:**
- Framer Motion 12.23.25 - Animation library for React components
- Embla Carousel React 8.6.0 - Carousel/slider component

**Media & Visualization:**
- video.js 8.23.4 - Video player (main app)
- hls.js 1.6.15 - HLS streaming protocol support (video-player sub-package)
- Recharts 2.15.4 - Charting library

**Utilities:**
- zod 3.25.76 - TypeScript-first schema validation
- date-fns 3.6.0 - Date utility library
- clsx 2.1.1 - Conditional classname utility
- input-otp 1.4.2 - OTP input component
- react-day-picker 8.10.1 - Date picker component
- react-resizable-panels 2.1.9 - Resizable panel layout
- vaul 0.9.9 - Drawer component library
- cmdk 1.1.1 - Command palette/search component
- sonner 1.7.4 - Toast notification library

**Build & Development:**
- Vite 5.4.19 - Build tool and dev server
- @vitejs/plugin-react-swc 3.11.0 - React support with SWC compiler
- vite-plugin-pwa 1.2.0 - Progressive Web App support

**Linting & Code Quality:**
- ESLint 9.32.0 - JavaScript/TypeScript linting
- @eslint/js 9.32.0 - ESLint base configuration
- typescript-eslint 8.38.0 - TypeScript ESLint support
- eslint-plugin-react-hooks 5.2.0 - React hooks linting rules
- eslint-plugin-react-refresh 0.4.20 - React refresh validation
- globals 15.15.0 - Global variables configuration
- lovable-tagger 1.1.11 (main), 1.1.13 (video-player) - Component tagging for development

**Testing (video-player only):**
- Vitest 3.2.4 - Vite-native unit test framework
- @testing-library/react 16.0.0 - React component testing utilities
- @testing-library/jest-dom 6.6.0 - Custom Jest matchers
- jsdom 20.0.3 - DOM implementation for Node.js

## Key Dependencies

**Critical:**
- React 18.3.1 - Core UI rendering
- TanStack React Query 5.83.0 - Essential for any server state, data fetching, and caching
- React Hook Form 7.61.1 - Form handling (used in inspection/incident reporting)
- Tailwind CSS 3.4.17 - All styling

**UI Component System:**
- @radix-ui/* packages - Complete accessible component primitives
- Lucide React 0.462.0 - 1700+ icons available

**Validation & Safety:**
- zod 3.25.76 - Type-safe schema validation used for forms and data structures
- TypeScript 5.8.3 - Type safety across codebase

**Media:**
- video.js 8.23.4 - Training video playback (main app)
- hls.js 1.6.15 - HLS streaming support (video-player for adaptive bitrate)

## Configuration

**Environment:**
- No `.env` variables detected in source code imports
- `.env.local` file present (secrets not readable per security policy)
- Development mode: `vite-plugin-pwa` component tagger active
- Build modes: standard and development modes via `vite build --mode development`

**Build:**
- Vite configuration: `vite.config.ts` (main app) and `video-player/vite.config.ts`
- TypeScript configuration: `tsconfig.json` (references `tsconfig.app.json` and `tsconfig.node.json`)
- Tailwind config: `tailwind.config.ts` - custom color palette with CSS variables
- ESLint config: `eslint.config.js` - flat config format with React/TypeScript support
- PostCSS config: `postcss.config.js` - autoprefixer for vendor prefixes

**TypeScript Settings:**
- Target: ES2020
- Module: ESNext
- JSX: react-jsx
- Base URL: `.` with path alias `@/*` → `./src/*`
- Strict mode: disabled (noUnusedLocals, noUnusedParameters, noImplicitAny all false)
- skipLibCheck: true

## Platform Requirements

**Development:**
- Node.js 22.17.0 or compatible (v22.x tested)
- npm 11.5.2 or compatible package manager
- Any modern code editor (VS Code recommended)
- Browser with ES2020+ support

**Production:**
- Modern browser (Chrome, Firefox, Safari, Edge recent versions)
- Client-side only - no backend server required for core functionality
- Video storage: supports external URLs (tested with Google Cloud Storage)
- Optional PWA: works offline with service worker support

**Build Output:**
- Vite builds to `dist/` directory
- Server: configured to run on `::` (IPv6/IPv4) port 8080 during dev

---

*Stack analysis: 2026-02-25*
