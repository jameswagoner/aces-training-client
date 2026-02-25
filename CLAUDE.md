# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a construction safety training platform built with Vite, React, TypeScript, and shadcn/ui. The application delivers training modules with video content, forms, and quizzes to construction workers. It's currently developed with mock data but designed to integrate with a backend API.

## Commands

### Development
- `npm run dev` - Start the Vite dev server (runs on http://localhost:8080)
- `npm run build` - Create a production build
- `npm run build:dev` - Create a development mode build
- `npm run lint` - Run ESLint on the codebase
- `npm run preview` - Preview the built application locally

**Note**: The project also has a `bun.lockb` file present, suggesting bun can be used as an alternative package manager.

## Architecture

### Directory Structure

**Pages** (`src/pages/`)
- Route-based page components that form the main application flow
- `DashboardPage` - Main training dashboard showing progress and module list
- `TrainingPage` - Training modules listing and browsing
- `ModuleDetailPage` - Individual module with video, form, or quiz content
- `SafetyPage` - Safety information page
- `ProfilePage` - User profile and settings
- `LoginPage` - Authentication page
- `Index` - Landing/home page

**Components** (`src/components/`)
- `AppLayout` - Main layout wrapper with header and navigation
- `DesktopSidebar` / `BottomNavigation` - Navigation components for different screen sizes
- `ModuleCard` - Reusable component displaying module information and progress
- `ModuleForm` - Dynamic form renderer for training form content
- `ModuleQuiz` - Quiz/assessment component
- `IncidentReportForm` - Incident reporting form
- `ProgressRing` - Circular progress visualization
- `VideoPlayer` - Video.js-based player for video content
- `ui/` - 51+ shadcn/ui primitive components (Button, Card, Dialog, Form, etc.)

**Types** (`src/types/`)
- `training.ts` - Core domain types: `TrainingModule`, `UserProfile`, `Certificate`, `FormDefinition`, `FormField`, `QuizQuestion`
- Module statuses: `'pending' | 'in_progress' | 'complete' | 'overdue'`
- Content types: `'video' | 'pdf' | 'form'`
- Form field types: `'section' | 'text' | 'textarea' | 'select' | 'date' | 'number' | 'image' | 'checkbox' | 'toggle' | 'radio'`

**Data** (`src/data/`)
- `mockData.ts` - Mock data for users, modules, certificates, and other domain entities
- Used for development until backend integration

**Hooks** (`src/hooks/`)
- `use-mobile.tsx` - Mobile breakpoint detection hook
- `use-toast.ts` - Toast notification system integration

**Utils** (`src/lib/`)
- `utils.ts` - `cn()` function for merging Tailwind classes with `clsx` and `tailwind-merge`

### Key Patterns

**Routing**
- React Router v7 manages page-level navigation
- Routes defined in `App.tsx` with path parameters for modules (e.g., `/module/:id`)
- All custom routes must be added before the catch-all `*` route

**State Management**
- React Query (`@tanstack/react-query`) is installed but currently minimal usage
- Props-based component communication
- Mock data in `mockData.ts` used as the source of truth during development

**Forms**
- React Hook Form for form management
- Zod for schema validation
- Dynamic form field rendering from `FormDefinition` objects
- Form fields have types, validation rules, and display configurations

**Styling**
- Tailwind CSS for utility-first styling
- shadcn/ui components for consistent design system
- Framer Motion for animations (used in dashboard and page transitions)
- Custom color scheme in `tailwind.config.ts`
- CSS variables for theming

**UI Components**
- Use shadcn/ui components from `src/components/ui/`
- Import pattern: `import { Button } from "@/components/ui/button"`
- Build custom components on top of these primitives

### Data Flow

1. Mock data originates in `src/data/mockData.ts`
2. Pages fetch/use data and pass to child components via props
3. Forms collect data using react-hook-form with Zod validation
4. Components emit events back up through callbacks
5. Future: Replace mock data calls with React Query API queries

## Development Notes

**Lovable Integration**
- This project was initially created with Lovable.dev and includes the `lovable-tagger` plugin
- Changes made in Lovable sync to this Git repo automatically
- The `componentTagger()` plugin runs in development mode only

**Video Player**
- Uses video.js (v8.23.4) for video playback
- Configured in `VideoPlayer` component
- Supports various video formats and provides HLS streaming capability

**Package Manager**
- Primary: npm (see `package.json` and `package-lock.json`)
- Alternative: bun (lockfile present as `bun.lockb`)

**ESLint Configuration**
- TypeScript ESLint with recommended configs
- React Hooks rules enforced
- React Refresh warnings for proper HMR export patterns
- Unused vars rule disabled

**PWA Support**
- `vite-plugin-pwa` installed for Progressive Web App capabilities
- Configured in `vite.config.ts`

## File Path Aliases

The Vite config defines `@` as an alias to `src/`:
- `import { Button } from "@/components/ui/button"` resolves to `src/components/ui/button`
- Used consistently throughout the codebase
