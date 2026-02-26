# Phase 8: Module Content - Research

**Researched:** 2026-02-25
**Domain:** Module detail API integration, signed URL video/PDF playback, debounced progress reporting, server-side quiz grading, module lifecycle mutations, and cross-app cache invalidation
**Confidence:** HIGH

## Summary

Phase 8 replaces the mock-data-driven `ModuleDetailPage` with live API data and wires up all module lifecycle operations (start, progress, quiz submit, complete) as TanStack Query mutations. The page currently imports `mockModules` from `src/data/mockData.ts` and renders content based on the local `TrainingModule` type. This phase must: (1) fetch the module detail from `GET /modules/:id` and transform it using the existing `transformModuleDetail()` function, (2) fetch signed URLs on demand for video/PDF content so they are fresh when playback begins, (3) report video progress to the API with an 8-second debounce, (4) submit quiz answers to the server for grading instead of checking `correctAnswer` client-side, and (5) invalidate module list, module detail, certificates, and profile caches when a module is completed.

The infrastructure from Phase 6 (Axios client, transformers, query keys) and Phase 7 (AuthContext, ProtectedRoute) is already in place. This phase builds on that foundation by creating React Query hooks (`useModuleDetail`, `useSignedUrl`, `useStartModule`, `useReportProgress`, `useSubmitQuiz`, `useCompleteModule`) and refactoring `ModuleDetailPage` and `ModuleQuiz` to consume them. No new npm dependencies are required.

The primary technical challenges are: (a) signed URLs expire (assumed 5-15 minutes) so they must be fetched immediately before playback and cached with a short `staleTime`, (b) the video player fires `onProgress` callbacks many times per second so progress reporting must be debounced to avoid overwhelming the API, (c) the quiz component currently checks `correctAnswer` client-side but `correctAnswer` is set to `-1` for server-graded questions (decision from Phase 6), requiring the quiz flow to change from immediate feedback to submit-then-show-results, and (d) module completion must invalidate multiple independent query caches so the dashboard, training list, certificates, and profile all reflect the change without manual refresh.

**Primary recommendation:** Create custom hooks in `src/hooks/` for all module API operations (queries and mutations), refactor `ModuleDetailPage` to use `useModuleDetail` and `useSignedUrl` instead of mock data, refactor `ModuleQuiz` to submit answers to the server, and implement debounced progress reporting using a `useRef`-based throttle. All cache invalidation happens in mutation `onSuccess` callbacks using the existing `queryKeys` hierarchy.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| MODC-01 | User can view module detail with steps from API | `useModuleDetail(id)` hook wraps `GET /modules/:id` with `useQuery`, transforms via `transformModuleDetail()`. `ModuleDetailPage` replaces `mockModules.find()` with this hook. Steps (video, PDF, form, quiz) come from `ApiModuleDetail.steps[]`. |
| MODC-02 | Video player receives fresh signed URL fetched immediately before playback | `useSignedUrl(moduleId, stepId, type)` hook wraps `GET /modules/:id/steps/:stepId/signed-url` with `useQuery({ enabled: false })`. Called via `refetch()` when user clicks play. Short `staleTime` (2 minutes) and `gcTime` (5 minutes) prevent reuse of expired URLs. URL passed to `VideoPlayer.src` prop. |
| MODC-03 | PDF content uses signed URL fetched on demand | Same `useSignedUrl` hook with `type: 'pdf'`. URL opened in new tab or iframe when user clicks "Start Reading". |
| MODC-04 | Module start lifecycle called when user begins a pending module | `useStartModule()` mutation wraps `POST /modules/:id/start`. Called when user clicks "Start Training"/"Start Form" and module status is `pending`. Invalidates module detail cache on success so status updates to `in_progress`. |
| MODC-05 | Video progress reported to API with debouncing (max once per 8 seconds) | `useReportProgress(moduleId)` returns a debounced callback. Internally uses `useRef` for a timestamp-based throttle (last report time + 8000ms check). Calls `POST /modules/:id/progress` with `{ progress: number }`. Fire-and-forget -- no cache invalidation needed. |
| MODC-06 | Quiz answers submitted to server for validation (replacing client-side scoring) | `useSubmitQuiz(moduleId)` mutation wraps `POST /modules/:id/quiz-submit` with `{ answers: Record<string, number> }`. Returns `ApiQuizSubmissionResponse` with `passed`, `score`, `total_questions`, `correct_answers`. `ModuleQuiz` collects all answers then submits batch, replaces per-question `correctAnswer` checking. |
| MODC-07 | Module completion called after quiz pass or form submission | `useCompleteModule(moduleId)` mutation wraps `POST /modules/:id/complete`. Called after quiz passes or form submits. Triggers broad cache invalidation (see MODC-09). |
| MODC-08 | Form definition fetched from API for form-type module steps | Form definition is included in the module detail response (`ApiModuleDetail.steps[].form_definition`). No separate fetch needed -- `transformModuleDetail()` already transforms it. The `ModuleForm` component receives `formDefinition` as a prop from the page. |
| MODC-09 | Module completion invalidates module list, module detail, certificates, and profile query caches | `useCompleteModule` `onSuccess` callback calls `queryClient.invalidateQueries` for `queryKeys.modules.all()`, `queryKeys.certificates.all()`, and `queryKeys.user.profile()`. Prefix matching on `modules.all()` invalidates both the list and detail caches. |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @tanstack/react-query | ^5.83.0 (existing) | `useQuery` for module detail and signed URLs, `useMutation` for start/progress/quiz/complete | Already installed. v5 `useMutation` with `onSuccess` callback is the standard pattern for cache invalidation after mutations. `enabled: false` + `refetch()` pattern supports on-demand signed URL fetching. |
| axios | ^1.13.5 (existing) | HTTP client for all API calls through `apiClient` | Already installed and configured with JWT interceptors. All hooks use `apiClient.get()` / `apiClient.post()`. |
| hls.js | ^1.6.15 (existing) | HLS video playback | Already installed and used by `VideoPlayer`. No changes needed to the player itself -- only the `src` prop changes from mock URL to signed URL. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| No new dependencies | -- | Debounce/throttle | Hand-rolled `useRef` timestamp check for 8-second throttle. Simpler than adding `use-debounce` or `lodash.throttle` for a single use case. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `useRef` timestamp throttle | `use-debounce` npm package | Adds a dependency for one use case. The `useRef` pattern is 10 lines and perfectly suited to progress reporting where we want the first call immediately and subsequent calls throttled. |
| `enabled: false` + `refetch()` for signed URLs | Always-enabled `useQuery` with very short `staleTime` | Always-enabled would fetch the URL on mount even if the user never clicks play. On-demand is more efficient for mobile construction workers on limited data plans. |
| Batch quiz submission (all answers at once) | Per-question submission | Per-question requires N API calls for N questions. Batch submission is one call with all answers. The API endpoint (`POST /modules/:id/quiz-submit`) expects a single `answers` object. |

**Installation:**

```bash
# No new packages needed -- all dependencies are already installed
```

## Architecture Patterns

### Recommended Project Structure

```
src/
  hooks/
    use-module-detail.ts     # useQuery for GET /modules/:id
    use-signed-url.ts        # useQuery (enabled: false) for signed URL fetch
    use-module-mutations.ts  # useMutation hooks: start, progress, quiz, complete
  pages/
    ModuleDetailPage.tsx     # Refactored to use hooks instead of mockData
  components/
    ModuleQuiz.tsx           # Refactored for server-side grading
    ModuleForm.tsx           # Minor: onComplete receives mutation callback
    video-player/
      VideoPlayer.tsx        # No changes -- receives signed URL via src prop
  lib/
    api-client.ts            # Existing -- no changes
    transformers.ts          # Existing -- no changes
    query-keys.ts            # Existing -- no changes
  types/
    api.ts                   # Existing -- no changes
    training.ts              # Existing -- no changes
```

### Pattern 1: Module Detail Query Hook

**What:** A custom hook that wraps `useQuery` for fetching a single module by ID, transforms the API response, and returns the typed `TrainingModule`.

**When to use:** In `ModuleDetailPage` to replace `mockModules.find()`.

**Example:**

```typescript
// src/hooks/use-module-detail.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformModuleDetail } from '@/lib/transformers';
import type { ApiModuleDetail } from '@/types/api';

export function useModuleDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.modules.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiModuleDetail>(`/modules/${id}`);
      return transformModuleDetail(data);
    },
    enabled: !!id,
  });
}
```

Source: [TanStack Query v5 -- useQuery reference](https://tanstack.com/query/v5/docs/framework/react/reference/useQuery)

### Pattern 2: On-Demand Signed URL Fetch

**What:** A query hook with `enabled: false` that only fetches when explicitly called via the returned `refetch()` function. Configured with a short `staleTime` (2 minutes) since signed URLs expire.

**When to use:** Before video playback starts or when opening a PDF. The URL is fetched just-in-time to minimize the chance of expiry.

**Example:**

```typescript
// src/hooks/use-signed-url.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type { ApiSignedUrlResponse } from '@/types/api';

export function useSignedUrl(moduleId: string, type: 'video' | 'pdf') {
  return useQuery({
    queryKey: queryKeys.modules.signedUrl(moduleId, type),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiSignedUrlResponse>(
        `/modules/${moduleId}/signed-url`,
        { params: { type } }
      );
      return data.url;
    },
    enabled: false,   // only fetch on refetch() call
    staleTime: 2 * 60 * 1000,  // 2 minutes -- shorter than URL expiry
    gcTime: 5 * 60 * 1000,     // 5 minutes garbage collection
  });
}
```

Usage in `ModuleDetailPage`:

```typescript
const { data: videoUrl, refetch: fetchVideoUrl } = useSignedUrl(id, 'video');

const handleStartVideo = async () => {
  const { data: url } = await fetchVideoUrl();
  // url is now fresh -- pass to VideoPlayer
};
```

Source: [TanStack Query v5 -- useQuery enabled option](https://tanstack.com/query/v5/docs/framework/react/reference/useQuery), project decision in STATE.md ("videoUrl/pdfUrl left undefined in transformModuleDetail -- populated from signed URL fetch separately")

### Pattern 3: Debounced Progress Reporting (Throttle)

**What:** A hook that returns a callback for reporting video progress to the API, throttled to fire at most once per 8 seconds. Uses `useRef` to track the timestamp of the last report without causing re-renders.

**When to use:** Connected to `VideoPlayer`'s `onProgress` callback.

**Example:**

```typescript
// Inside use-module-mutations.ts or a separate hook
import { useRef, useCallback } from 'react';
import { apiClient } from '@/lib/api-client';

const THROTTLE_MS = 8_000;

export function useReportProgress(moduleId: string) {
  const lastReportRef = useRef<number>(0);

  const reportProgress = useCallback(
    (progress: number) => {
      const now = Date.now();
      if (now - lastReportRef.current < THROTTLE_MS) return;
      lastReportRef.current = now;

      // Fire-and-forget -- no need to await or invalidate cache
      apiClient.post(`/modules/${moduleId}/progress`, {
        progress: Math.round(progress),
      }).catch(() => {
        // Silently ignore progress reporting errors
        // The next report will try again
      });
    },
    [moduleId]
  );

  return reportProgress;
}
```

Source: [React debounce and throttle with hooks](https://divyanshu013.dev/blog/react-debounce-throttle-hooks/), [Optimizing API Calls in React: Debounce Strategies](https://blog.openreplay.com/optimizing-api-calls-react-debounce-strategies/)

### Pattern 4: Mutation with Multi-Cache Invalidation

**What:** A `useMutation` hook whose `onSuccess` callback invalidates multiple independent query caches using the `queryKeys` hierarchy. Uses `Promise.all` to invalidate concurrently.

**When to use:** After module completion, which affects modules (list + detail), certificates, and user profile.

**Example:**

```typescript
// src/hooks/use-module-mutations.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export function useCompleteModule(moduleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/modules/${moduleId}/complete`);
      return data;
    },
    onSuccess: () => {
      // Invalidate all related caches so the app reflects the completion
      // queryKeys.modules.all() prefix-matches both list and detail queries
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.modules.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() }),
      ]);
    },
  });
}
```

Source: [Invalidations from Mutations -- TanStack Query docs](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations), [TanStack Query v5 Mutations docs](https://tanstack.com/query/v5/docs/react/guides/mutations)

### Pattern 5: Server-Side Quiz Grading Flow

**What:** Instead of checking `correctAnswer` per question as the user answers, collect all answers into a `Record<string, number>` and submit as a batch. The server returns the grading result with `passed`, `score`, and `correct_answers`.

**When to use:** Replaces the client-side grading in `ModuleQuiz`. The `correctAnswer: -1` sentinel value (Phase 6 decision) means client-side checking always says "wrong." The entire quiz flow must change.

**Quiz flow change:**

```
BEFORE (client-side grading):
  1. User selects answer
  2. User clicks "Confirm"
  3. Component checks selectedAnswer === correctAnswer
  4. Shows green/red immediately
  5. User clicks "Next" or "See Results"
  6. Results shown with local score

AFTER (server-side grading):
  1. User selects answer
  2. User clicks "Next" (no confirm/immediate feedback)
  3. Repeat for all questions
  4. User clicks "Submit Quiz"
  5. All answers sent to POST /modules/:id/quiz-submit
  6. Server returns { passed, score, total_questions, correct_answers }
  7. Results screen shows score and pass/fail
```

**Example mutation:**

```typescript
export function useSubmitQuiz(moduleId: string) {
  return useMutation({
    mutationFn: async (answers: Record<string, number>) => {
      const { data } = await apiClient.post<ApiQuizSubmissionResponse>(
        `/modules/${moduleId}/quiz-submit`,
        { answers }
      );
      return data;
    },
  });
}
```

Source: Project decision in Phase 6 ("Set correctAnswer to -1 as sentinel value for server-side graded quiz questions"), `ApiQuizSubmissionResponse` type already defined in `src/types/api.ts`

### Anti-Patterns to Avoid

- **Fetching signed URL on component mount:** Signed URLs expire. Fetching on mount means the URL may be stale by the time the user clicks play (especially if they read the description first). Always use `enabled: false` + `refetch()` to fetch just-in-time.
- **Reporting progress on every `onProgress` callback:** The video player fires progress events many times per second. Without throttling, the API would receive hundreds of requests during a 5-minute video. Always throttle to max 1 request per 8 seconds.
- **Client-side grading with `correctAnswer: -1`:** The sentinel value means every answer would be marked wrong. Must submit to server for actual grading.
- **Awaiting progress reports:** Progress reporting is fire-and-forget. `await`ing the API call in the `onProgress` handler would block video playback if the network is slow. Use `.catch(() => {})` to silently handle errors.
- **Calling `apiClient` directly in components:** All API calls go through hooks. Components receive data and callbacks as props or from hooks.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Data fetching and caching | Raw `useEffect` + `useState` for API calls | `useQuery` from TanStack Query | Handles loading, error, caching, stale data, background refetch, garbage collection. Building this manually is 50+ lines per query and misses edge cases. |
| Mutation side effects | Manual state updates after API calls | `useMutation` with `onSuccess` invalidation | `useMutation` provides `isPending` for loading states, `isError` for error handling, and `onSuccess` for cache invalidation. |
| API response caching | Custom cache with `Map` or `localStorage` | TanStack Query cache with `staleTime`/`gcTime` | Query cache handles staleness, garbage collection, background refetch, and prefix-matching invalidation. Custom caches miss all of this. |
| Throttle/debounce for one use case | Installing `lodash` or `use-debounce` package | `useRef` timestamp check | 10 lines of code vs. adding a dependency. The pattern is trivially simple for a single throttled callback. |

**Key insight:** This phase is primarily about wiring -- connecting existing UI components (VideoPlayer, ModuleQuiz, ModuleForm) to existing API infrastructure (apiClient, transformers, queryKeys) through React Query hooks. No new UI patterns or libraries are needed.

## Common Pitfalls

### Pitfall 1: Signed URL Expires Before Playback

**What goes wrong:** The signed URL is fetched when the module detail page loads. The user reads the description for 10 minutes before clicking play. The URL has expired. The video player gets a 403 error.
**Why it happens:** The URL is fetched eagerly instead of on-demand. Or the URL is cached with the default 5-minute `staleTime` and reused after it has actually expired on the server.
**How to avoid:** Use `enabled: false` on the signed URL query so it only fetches on `refetch()`. Set `staleTime` to 2 minutes (shorter than the assumed 5-15 minute server expiry). On the "Start Training" button click, call `refetch()` and wait for the result before passing the URL to the video player.
**Warning signs:** 403 errors in the Network tab on video segment requests. The video player shows an error overlay.

### Pitfall 2: Progress Reporting Floods the API

**What goes wrong:** The video player's `onProgress` callback fires once per `timeupdate` event (~4 times per second in most browsers). Without throttling, a 5-minute video sends 1,200 progress reports.
**Why it happens:** The `onProgress` callback is connected directly to `apiClient.post()` without any rate limiting.
**How to avoid:** Implement the `useRef` timestamp throttle (Pattern 3). Check `Date.now() - lastReportRef.current >= 8000` before making the API call.
**Warning signs:** Browser Network tab shows dozens of `/modules/:id/progress` requests per minute. Server rate limiter triggers 429 responses.

### Pitfall 3: Quiz Shows All Answers Wrong Due to correctAnswer: -1

**What goes wrong:** The existing `ModuleQuiz` checks `selectedAnswer === question.correctAnswer`. Since `correctAnswer` is `-1` for all questions (Phase 6 decision), every answer shows as incorrect. The user can never pass the quiz.
**Why it happens:** The quiz component was not updated when `correctAnswer` was changed to a sentinel value. It still uses client-side grading logic.
**How to avoid:** Change `ModuleQuiz` to collect all answers without revealing correct/incorrect per question. Submit all answers as a batch via `useSubmitQuiz()`. Show results from the server response (`ApiQuizSubmissionResponse.passed`, `.score`).
**Warning signs:** Every quiz attempt shows 0% score. Users cannot complete any module with a quiz.

### Pitfall 4: Module Completion Doesn't Update Other Pages

**What goes wrong:** User completes a module, navigates to the dashboard, and still sees the module as "in_progress." Certificates list doesn't show the new certificate. Profile stats are stale.
**Why it happens:** The completion mutation succeeds but doesn't invalidate the related query caches. React Query serves stale data from cache.
**How to avoid:** In `useCompleteModule`'s `onSuccess`, invalidate `queryKeys.modules.all()` (covers both list and detail), `queryKeys.certificates.all()`, and `queryKeys.user.profile()`. The prefix matching on `modules.all()` ensures both `modules.list(...)` and `modules.detail(id)` are invalidated.
**Warning signs:** Navigating between pages shows inconsistent data. Refreshing the page fixes it.

### Pitfall 5: Race Condition Between Start Module and Progress Reporting

**What goes wrong:** User clicks "Start Training" on a pending module. The `useStartModule` mutation fires to transition status to `in_progress`. Before the mutation completes, the video starts playing and progress is reported. The server rejects the progress report because the module is still in `pending` status.
**How to avoid:** Await the `startModule` mutation before starting video playback. In the button handler: `await startModule.mutateAsync()`, then `await fetchVideoUrl()`, then set playing state.
**Warning signs:** 422 or 400 errors on progress reports for newly started modules.

### Pitfall 6: Module Detail Steps Structure vs. Current Flat TrainingModule

**What goes wrong:** The existing `TrainingModule` type has a flat structure (one `videoUrl`, one `formDefinition`, one `questions` array). The API returns `steps: ApiModuleStep[]` which is an ordered list of different step types. If a module has both a video step AND a quiz step, the code needs to handle them as ordered steps, not as flat optional fields.
**Why it happens:** The mock data has a flat structure because there was no concept of ordered steps. The transformer (`transformModuleDetail`) already handles the mapping -- it extracts quiz questions from quiz-type steps and form definition from form-type steps.
**How to avoid:** The existing `transformModuleDetail()` function already maps `steps[]` into the flat `TrainingModule` shape. For Phase 8, this is sufficient. However, when fetching signed URLs, you need the step ID from `ApiModuleDetail.steps[]`, which is not preserved in the transformed `TrainingModule`. Solution: either (a) store the raw `ApiModuleDetail` alongside the transformed result, or (b) extract the video/PDF step IDs during transformation and add them to the transformed type, or (c) derive the signed URL endpoint from the module ID + content type rather than step ID. Research the actual API endpoint structure.
**Warning signs:** Unable to construct the signed URL request because the step ID is lost during transformation.

## Code Examples

Verified patterns from the existing codebase and TanStack Query v5 documentation:

### Complete Module Detail Hook

```typescript
// src/hooks/use-module-detail.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { transformModuleDetail } from '@/lib/transformers';
import type { ApiModuleDetail } from '@/types/api';

export function useModuleDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.modules.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiModuleDetail>(`/modules/${id}`);
      return transformModuleDetail(data);
    },
    enabled: !!id,
  });
}
```

### Complete Signed URL Hook

```typescript
// src/hooks/use-signed-url.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type { ApiSignedUrlResponse } from '@/types/api';

export function useSignedUrl(moduleId: string, type: 'video' | 'pdf') {
  return useQuery({
    queryKey: queryKeys.modules.signedUrl(moduleId, type),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiSignedUrlResponse>(
        `/modules/${moduleId}/signed-url`,
        { params: { type } }
      );
      return data.url;
    },
    enabled: false,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}
```

### Complete Module Mutations Hook

```typescript
// src/hooks/use-module-mutations.ts
import { useRef, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type { ApiQuizSubmissionResponse } from '@/types/api';

const PROGRESS_THROTTLE_MS = 8_000;

export function useStartModule(moduleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/modules/${moduleId}/start`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.modules.detail(moduleId) });
    },
  });
}

export function useReportProgress(moduleId: string) {
  const lastReportRef = useRef<number>(0);

  return useCallback(
    (progress: number) => {
      const now = Date.now();
      if (now - lastReportRef.current < PROGRESS_THROTTLE_MS) return;
      lastReportRef.current = now;

      apiClient
        .post(`/modules/${moduleId}/progress`, { progress: Math.round(progress) })
        .catch(() => {}); // Fire-and-forget
    },
    [moduleId]
  );
}

export function useSubmitQuiz(moduleId: string) {
  return useMutation({
    mutationFn: async (answers: Record<string, number>) => {
      const { data } = await apiClient.post<ApiQuizSubmissionResponse>(
        `/modules/${moduleId}/quiz-submit`,
        { answers }
      );
      return data;
    },
  });
}

export function useCompleteModule(moduleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/modules/${moduleId}/complete`);
      return data;
    },
    onSuccess: () => {
      // Prefix match on modules.all() invalidates both list and detail
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.modules.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() }),
      ]);
    },
  });
}
```

### ModuleDetailPage Refactored (Key Sections)

```typescript
// Key changes in ModuleDetailPage.tsx:
import { useModuleDetail } from '@/hooks/use-module-detail';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { useStartModule, useReportProgress, useCompleteModule } from '@/hooks/use-module-mutations';

export default function ModuleDetailPage() {
  const { id } = useParams();
  const { data: module, isLoading, isError } = useModuleDetail(id!);
  const { refetch: fetchVideoUrl, data: videoUrl } = useSignedUrl(id!, 'video');
  const { refetch: fetchPdfUrl, data: pdfUrl } = useSignedUrl(id!, 'pdf');
  const startModule = useStartModule(id!);
  const reportProgress = useReportProgress(id!);
  const completeModule = useCompleteModule(id!);

  const handleStartTraining = async () => {
    if (module?.status === 'pending') {
      await startModule.mutateAsync();
    }
    if (module?.contentType === 'video') {
      const { data: url } = await fetchVideoUrl();
      // url is ready -- set state to show video player with this src
    } else if (module?.contentType === 'pdf') {
      const { data: url } = await fetchPdfUrl();
      // url is ready -- open PDF
    }
  };

  // Video player receives reportProgress as onProgress callback
  // <VideoPlayer src={videoUrl} onProgress={reportProgress} ... />
}
```

### ModuleQuiz Refactored for Server Grading (Key Changes)

```typescript
// Key changes in ModuleQuiz.tsx:
// Remove: immediate correctAnswer checking per question
// Add: collect answers, submit batch, show server results

interface ModuleQuizProps {
  questions: QuizQuestion[];
  moduleTitle: string;
  onComplete: (passed: boolean, score: number, total: number) => void;
  onRetry: () => void;
  onSubmit: (answers: Record<string, number>) => Promise<ApiQuizSubmissionResponse>;
  isSubmitting: boolean;
}

// State changes:
// - Remove isAnswered, isCorrect per-question state
// - Add answers: Record<string, number> to accumulate selections
// - On last question "Submit Quiz" button calls onSubmit(answers)
// - onSubmit returns server result, component shows results screen
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side quiz grading | Server-side grading via API | Phase 6 decision (correctAnswer: -1) | Quiz component must batch-submit answers instead of checking per-question |
| `onSuccess` / `onError` on `useQuery` | Removed in TanStack Query v5 -- use `useMutation` callbacks or component logic | TanStack Query v5 | All side effects (toast, navigation) go in mutation `onSuccess`, not query callbacks |
| `cacheTime` option | `gcTime` option | TanStack Query v5 | Renamed for clarity; same behavior |
| `keepPreviousData: true` | `placeholderData: keepPreviousData` (imported function) | TanStack Query v5 | Not directly used in this phase but good to know for pagination in Phase 9 |

**Deprecated/outdated:**
- `react-query` v3/v4 callback pattern: `onSuccess` on `useQuery` is removed in v5. Use `useMutation` callbacks for mutations. For queries, handle side effects in the component.
- Client-side quiz scoring: No longer valid since `correctAnswer` is `-1` for all server-graded questions.

## Open Questions

1. **Signed URL endpoint path**
   - What we know: `ApiSignedUrlResponse` type is defined with `url` and `expires_at` fields. The query key factory has `modules.signedUrl(id, type)`.
   - What's unclear: The exact endpoint path. Could be `GET /modules/:id/signed-url?type=video`, `GET /modules/:id/steps/:stepId/signed-url`, or `GET /modules/:moduleId/content-url`.
   - Recommendation: Use `GET /modules/:id/signed-url?type=video|pdf` as the assumed path. The `API_REQUIREMENTS.md` documents `videoUrl` on the module response but the Phase 6 research decided to fetch signed URLs separately. The hook is a single line to update if the path differs.

2. **Signed URL TTL (Time to Live)**
   - What we know: STATE.md blocker: "Signed URL TTL from ACETrakx API is unconfirmed (assumed 5-15 min)."
   - What's unclear: The exact expiry duration.
   - Recommendation: Set `staleTime` to 2 minutes -- safely below the minimum assumed TTL. If the actual TTL is shorter (e.g., 60 seconds), reduce `staleTime` accordingly. The `expires_at` field in `ApiSignedUrlResponse` could also be used to dynamically set the stale time, but that adds complexity with marginal benefit.

3. **Quiz answer format**
   - What we know: `API_REQUIREMENTS.md` shows `{ "answers": { "q1": 2, "q2": 0 } }` with question ID keys. `ApiQuizQuestion.id` is a number. `QuizQuestion.id` (transformed) is a string.
   - What's unclear: Whether the API expects string keys (like `"q1"`) or numeric keys (like `"42"`), and whether the answer values are 0-indexed option indices or option strings.
   - Recommendation: Use string question IDs as keys (matching `QuizQuestion.id` which is `String(apiQuestion.id)`) and 0-based indices as values (matching `ApiQuizQuestion.options` array indices). This aligns with both the `API_REQUIREMENTS.md` example and the UI's selection model.

4. **Module start idempotency**
   - What we know: `POST /modules/:id/start` transitions from `pending` to `in_progress`.
   - What's unclear: What happens if the module is already `in_progress` and the user clicks "Continue Training." Does the server return an error or silently succeed?
   - Recommendation: Only call `startModule` when `module.status === 'pending'`. If already `in_progress`, skip the start call and proceed directly to content.

## Sources

### Primary (HIGH confidence)
- [TanStack Query v5 -- useQuery reference](https://tanstack.com/query/v5/docs/framework/react/reference/useQuery) -- `enabled`, `staleTime`, `gcTime` options, `refetch()` return
- [TanStack Query v5 -- useMutation reference](https://tanstack.com/query/v5/docs/framework/react/reference/useMutation) -- `onSuccess`, `mutateAsync()`, return type
- [TanStack Query v5 -- Invalidations from Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations) -- cache invalidation pattern in `onSuccess`
- [TanStack Query v5 -- Query Invalidation](https://tanstack.com/query/v5/docs/react/guides/query-invalidation) -- prefix matching, `invalidateQueries()` API
- Existing codebase: `src/types/api.ts` (ApiModuleDetail, ApiModuleStep, ApiQuizQuestion, ApiQuizSubmissionResponse, ApiSignedUrlResponse), `src/lib/transformers.ts` (transformModuleDetail, transformQuizQuestion), `src/lib/query-keys.ts` (queryKeys.modules.signedUrl), `src/components/video-player/VideoPlayer.tsx` (src prop, onProgress callback), `src/components/ModuleQuiz.tsx` (current client-side grading flow), `src/pages/ModuleDetailPage.tsx` (current mock data usage)

### Secondary (MEDIUM confidence)
- [Automatic Query Invalidation after Mutations -- TkDodo](https://tkdodo.eu/blog/automatic-query-invalidation-after-mutations) -- patterns for mutation/invalidation coordination
- [Optimizing API Calls in React: Debounce Strategies](https://blog.openreplay.com/optimizing-api-calls-react-debounce-strategies/) -- debounce vs throttle for progress reporting
- [React debounce and throttle with hooks](https://divyanshu013.dev/blog/react-debounce-throttle-hooks/) -- useRef timestamp pattern for throttling
- `API_REQUIREMENTS.md` in project root -- endpoint paths and request/response shapes (written from frontend perspective, not authoritative API spec)

### Tertiary (LOW confidence)
- Signed URL endpoint path (`/modules/:id/signed-url`) -- inferred from query key factory and project conventions; needs verification against live API
- Signed URL TTL (5-15 minutes) -- unconfirmed per STATE.md blocker
- Quiz answer format (string keys, 0-indexed values) -- inferred from API_REQUIREMENTS.md examples; needs verification

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies; all libraries already installed and validated in Phase 6
- Architecture: HIGH -- hooks pattern follows established React Query v5 best practices; existing infrastructure (api-client, transformers, query-keys) provides all building blocks
- Pitfalls: HIGH -- signed URL expiry, progress flooding, and cache invalidation are well-documented problems with known solutions; quiz sentinel value is a project-specific decision with clear implications
- Code examples: HIGH -- patterns verified against TanStack Query v5 official docs and existing codebase patterns

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable domain -- patterns rely on existing infrastructure and well-documented TanStack Query v5 APIs)
