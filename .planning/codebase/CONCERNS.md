# Codebase Concerns

**Analysis Date:** 2026-02-25

## Tech Debt

**Weak Type Safety in Form State:**
- Issue: `ModuleForm.tsx` uses `Record<string, any>` for form data state, allowing any value type without validation
- Files: `src/components/ModuleForm.tsx` (line 41)
- Impact: Form data is not properly typed, making it difficult to validate payloads and detect bugs. Invalid data can be submitted.
- Fix approach: Create a `FormDataRecord` type that validates field values against their field types. Use discriminated unions for different field types.

**Missing Cleanup in Timer-Based Simulations:**
- Issue: `ModuleDetailPage.tsx` creates `setInterval` timers but only clears them when reaching 100% progress. If user navigates away before completion, timers persist in memory.
- Files: `src/pages/ModuleDetailPage.tsx` (lines 50-74)
- Impact: Memory leaks. Multiple quick navigations without completing videos create orphaned timers that continue firing state updates on unmounted components.
- Fix approach: Use `useEffect` with cleanup function that clears intervals on unmount. Store interval IDs in `useRef` for proper cleanup.

**Unsafe setTimeout in Form Submission:**
- Issue: `ModuleForm.tsx` uses `setTimeout` for form submission simulation without cleanup or cancellation token
- Files: `src/components/ModuleForm.tsx` (lines 106-110)
- Impact: If form unmounts before timeout completes, state updates occur on unmounted component (React warning). No way to cancel pending submission.
- Fix approach: Use `useEffect` cleanup to cancel timeout. Consider using `useRef` to track submission state.

**Unvalidated Field Types in Form Rendering:**
- Issue: Form field validation logic in `ModuleForm.tsx` hardcodes exceptions for specific field types rather than using a structured validation map
- Files: `src/components/ModuleForm.tsx` (line 92: `field.type !== 'section' && field.type !== 'image' && field.type !== 'checkbox'`)
- Impact: Adding new field types requires updating multiple validation locations. Easy to miss edge cases.
- Fix approach: Create a `VALIDATION_RULES` map that defines which field types require validation. Use lookup instead of string comparisons.

## Known Bugs

**Form Submission Timestamps Not Recorded:**
- Symptoms: Form submission silently succeeds but no backend integration occurs. Submission timestamp is never captured.
- Files: `src/components/ModuleForm.tsx` (lines 89-111), `src/components/IncidentReportForm.tsx` (lines 77-88)
- Trigger: User fills out form and clicks Submit. Component shows success but data vanishes.
- Workaround: None currently. Forms only show success UI without persisting data.

**Video Progress Not Persisted Across Navigation:**
- Symptoms: Video progress resets to 0% if user navigates away and returns to module
- Files: `src/pages/ModuleDetailPage.tsx` (lines 28-31)
- Trigger: Start video, navigate to another page, return to module detail
- Workaround: Complete video without navigating away to reach success state

**Photo Upload Silently Fails Without Error Message:**
- Symptoms: Selecting photos that are corrupted or oversized produces no feedback
- Files: `src/components/ModuleForm.tsx` (lines 65-80), `src/components/IncidentReportForm.tsx` (lines 51-71)
- Trigger: Upload very large image files (>10MB) or corrupted JPEG files
- Workaround: Only use small, valid image files

**Mock Data Module Query Always Returns Undefined for Missing IDs:**
- Symptoms: Navigating to `/module/invalid-id` shows "Module not found" instead of 404 error page
- Files: `src/pages/ModuleDetailPage.tsx` (line 34: `mockModules.find((m) => m.id === id)`)
- Trigger: Navigate directly to `/module/nonexistent` URL
- Workaround: Only navigate through valid module cards

## Security Considerations

**Form Data Not Sanitized Before Display:**
- Risk: User-submitted form data (text fields, textareas) could contain malicious HTML/JavaScript
- Files: `src/components/ModuleForm.tsx` (lines 234-269), form data rendering
- Current mitigation: React escapes by default in JSX, but custom data handling (photos as base64) could be vulnerable
- Recommendations: Add HTML sanitization library (DOMPurify). Validate text input length limits. Implement CSRF protection for real form submissions.

**File Upload Size Not Validated:**
- Risk: Users could upload extremely large image files, exhausting storage and memory
- Files: `src/components/ModuleForm.tsx` (lines 65-80), `src/components/IncidentReportForm.tsx` (lines 51-71)
- Current mitigation: None. Only file type is checked (`file.type.startsWith('image/')`)
- Recommendations: Add file size validation (max 5MB per file). Add total photo count limit (max 10 per form). Implement client-side image compression before upload.

**Base64 Image Data in Memory:**
- Risk: Converting entire images to base64 strings stores uncompressed data in React state and browser memory
- Files: `src/components/ModuleForm.tsx` (lines 65-80), `src/components/IncidentReportForm.tsx` (lines 51-71)
- Current mitigation: None
- Recommendations: Store image references instead. Implement lazy compression. Consider uploading directly without base64 conversion. Add memory limits.

**No HTTPS Enforcement or Security Headers:**
- Risk: Form data transmitted in plain HTTP if deployed without SSL
- Files: `src/pages/ModuleDetailPage.tsx`, form submission handlers
- Current mitigation: None visible in client code
- Recommendations: Ensure backend enforces HTTPS. Add security headers (CSP, X-Frame-Options, etc). Implement token-based authentication.

## Performance Bottlenecks

**Inefficient Form Rendering with Large Field Arrays:**
- Problem: Every form field is re-rendered on any form state change due to parent component re-render
- Files: `src/components/ModuleForm.tsx` (lines 152-165)
- Cause: No memoization of `FormFieldRenderer` component. Each field state update triggers full section re-render.
- Improvement path: Wrap `FormFieldRenderer` in `React.memo()`. Consider moving field state to individual components.

**Video Player Creates New Instance on Every Parent Render:**
- Problem: `VideoPlayer` disposes and recreates video.js player on src/poster prop change
- Files: `src/components/VideoPlayer.tsx` (line 67 dependency array includes src, poster)
- Cause: Missing dependency array or incorrect deps force full re-initialization
- Improvement path: Separate effect for initialization vs. prop updates. Use video.js API to update src without full rebuild.

**Modal/Dialog Components Not Lazy Loaded:**
- Problem: All UI component libraries (Radix UI) imported and bundled even if not visible
- Files: `src/components/IncidentReportForm.tsx` (lines 8-22), multiple page components
- Cause: All dialog/modal imports are static, not code-split
- Improvement path: Use React.lazy() for modal content. Code-split heavy components.

**Large mockData File:**
- Problem: `mockData.ts` contains 200+ lines of mock test data loaded in all builds
- Files: `src/data/mockData.ts` (205 lines)
- Cause: All mock data imported and bundled into production
- Improvement path: Move mock data to separate dev-only module. Use environment variable to conditionally import.

## Fragile Areas

**ModuleDetailPage Multi-State Management:**
- Files: `src/pages/ModuleDetailPage.tsx`
- Why fragile: 6+ independent state variables manage content type, progress, completion, quiz, form states. No clear state machine. Easy to reach invalid state combinations (e.g., contentCompleted=true but showQuiz=true and showForm=false simultaneously).
- Safe modification: Introduce a single `currentStep` state enum: 'loading' | 'content' | 'quiz' | 'form' | 'completed'. This makes impossible states impossible.
- Test coverage: No tests exist for state transitions. Need tests for: video→quiz→form→complete flow, navigation during video, back button behavior.

**FormDefinition Type Allows Incomplete Data:**
- Files: `src/types/training.ts` (lines 17-24)
- Why fragile: Many fields are optional (`submission: any | null`) making validation complex. Field definitions have `options: string[] | null` allowing null for any field type.
- Safe modification: Create separate type definitions per field type. Use discriminated unions: `type FormField = TextFieldDef | SelectFieldDef | ImageFieldDef` where each type enforces required properties.
- Test coverage: No validation tests for form definitions. Add tests for: missing required fields, null options on select fields, mismatched correctAnswer indices.

**Interval-Based Progress Simulation:**
- Files: `src/pages/ModuleDetailPage.tsx` (lines 46-76), `src/components/ModuleForm.tsx` (lines 106-110)
- Why fragile: Hard-coded timeouts and progress increments (500ms, 800ms intervals, 5%/10% increments). If component unmounts mid-interval, callbacks fire on null state. No recovery mechanism.
- Safe modification: Create custom hook `useTimedProgress(targetPercent, onComplete)` that handles cleanup. Add abort controller for cancellation.
- Test coverage: Timer-based logic not tested. Add tests for cleanup, cancellation, and rapid mount/unmount cycles.

**Video.js Player Initialization:**
- Files: `src/components/VideoPlayer.tsx` (lines 29-67)
- Why fragile: Creates video element imperatively then initializes video.js. Player disposal relies on cleanup being called. DOM manipulation outside React lifecycle.
- Safe modification: Use React ref properly. Consider using video.js React wrapper or controlled component pattern. Add error handling for player initialization failures.
- Test coverage: No tests for player creation, disposal, or error cases. Need tests for missing video src, player cleanup on unmount.

## Scaling Limits

**Mock Data Hardcoded in Components:**
- Current capacity: ~10 modules in mockData, ~5 questions per module
- Limit: Adding 100+ modules requires manual data management. UI shows all modules at once with no pagination.
- Scaling path: 1) Implement pagination/lazy loading. 2) Move to API endpoint. 3) Add real backend with database.

**Form Validation Logic in Component:**
- Current capacity: ~20 fields per form
- Limit: Form validation logic tightly coupled to rendering. Adding conditional fields or complex validation requires modifying component.
- Scaling path: 1) Extract validation to separate schema (use Zod). 2) Move field rendering to plugin system. 3) Support nested form sections.

**In-Memory State Management:**
- Current capacity: Single user session only
- Limit: No persistence. No multi-device sync. Video progress, form submissions, quiz scores all lost on page refresh.
- Scaling path: 1) Implement localStorage for session persistence. 2) Add backend API for data sync. 3) Use React Query for server state.

## Dependencies at Risk

**video.js Without Type Definitions:**
- Risk: `@types/video.js` not listed in package.json. Types come from built-in definitions only. May cause type issues.
- Impact: Type errors in VideoPlayer. Autocomplete incomplete for video.js API.
- Migration plan: Add `@types/video.js` to devDependencies OR switch to TypeScript-first player library (React-Player, Plyr, HLS.js).

**No Testing Framework Installed:**
- Risk: package.json has no test runner (no Jest, Vitest, etc). vitest.config.ts exists but Vitest not in dependencies.
- Impact: Cannot run automated tests. All testing must be manual.
- Migration plan: Add `vitest` and `@testing-library/react` to devDependencies. Create test suite for critical components.

**No Build-Time Validation:**
- Risk: TypeScript strict mode not enforced. ESLint config exists but may not catch all issues.
- Impact: Weak type safety. Logic errors slip through. No pre-commit validation.
- Migration plan: Enable `"strict": true` in tsconfig.json. Add Prettier for formatting. Configure husky pre-commit hooks.

## Missing Critical Features

**No Offline Support:**
- Problem: App doesn't work without internet. No service worker caching for videos.
- Blocks: Users cannot access training on job sites without connectivity. vite-plugin-pwa installed but not configured.
- Impact: High for construction industry (outdoor, limited WiFi).

**No User Authentication:**
- Problem: No login system enforces who accesses what. LoginPage is mock with auto-redirect.
- Blocks: Cannot track per-user progress. Can't enforce module completion. No user isolation.
- Impact: Critical for compliance and reporting.

**No Backend Data Persistence:**
- Problem: All data is hardcoded mock data. Forms, quizzes, progress don't persist.
- Blocks: Cannot save user progress, incident reports, completed certificates. No audit trail.
- Impact: Critical. App is currently demo-only.

**No Real-Time Notifications:**
- Problem: No push notifications for overdue modules or incident alerts.
- Blocks: Users don't know when training is due. Incident reports don't trigger alerts.
- Impact: Medium for safety compliance.

## Test Coverage Gaps

**No Tests for Timer Cleanup:**
- What's not tested: setInterval cleanup when component unmounts. Timer cancellation. Memory leak scenarios.
- Files: `src/pages/ModuleDetailPage.tsx`, `src/components/ModuleForm.tsx`
- Risk: Timer-based bugs will only appear after extended use or rapid navigation. Production data loss possible.
- Priority: High

**No Tests for Form Validation:**
- What's not tested: Missing required fields detection. Checkbox field requirements. Image field constraints.
- Files: `src/components/ModuleForm.tsx` (lines 89-103)
- Risk: Invalid data could be submitted. Edge cases with field combinations not caught.
- Priority: High

**No Tests for Component State Transitions:**
- What's not tested: Video→Quiz→Form→Complete flow. Back button during different steps. Showing multiple overlays simultaneously.
- Files: `src/pages/ModuleDetailPage.tsx` (lines 25-32)
- Risk: Impossible states reached. User can trigger contradictory UI.
- Priority: High

**No Tests for Photo Upload Edge Cases:**
- What's not tested: Large file uploads (>50MB). Corrupted image files. Rapid repeated uploads. Browser storage limits.
- Files: `src/components/ModuleForm.tsx`, `src/components/IncidentReportForm.tsx`
- Risk: App crashes with large files. No feedback to user. Memory exhaustion.
- Priority: Medium

**No Tests for Video Player Initialization:**
- What's not tested: Missing video src. Player disposal on unmount. Source changes. Rapid mount/unmount cycles.
- Files: `src/components/VideoPlayer.tsx`
- Risk: Memory leaks. Player fails silently. Type errors at runtime.
- Priority: Medium

**No Tests for Routes and Navigation:**
- What's not tested: Invalid route navigation (e.g., /module/invalid). Back button. Deep linking.
- Files: `src/App.tsx`, all page components
- Risk: 404s not handled. History state corrupted. Broken internal links.
- Priority: Medium

---

*Concerns audit: 2026-02-25*
