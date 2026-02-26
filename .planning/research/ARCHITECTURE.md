# Architecture Research

**Domain:** React SPA API integration — replacing mock data with a real JWT-authenticated REST API
**Researched:** 2026-02-25
**Confidence:** HIGH

---

## Standard Architecture

### System Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│                            Page Layer (unchanged routes)                    │
│  ┌──────────────┐ ┌───────────────┐ ┌─────────────────┐ ┌──────────────┐  │
│  │ DashboardPage│ │ TrainingPage  │ │ ModuleDetailPage │ │ ProfilePage  │  │
│  │ SafetyPage   │ │ LoginPage     │ │                  │ │              │  │
│  └──────┬───────┘ └──────┬────────┘ └────────┬─────────┘ └──────┬───────┘  │
│         │                │                    │                   │          │
├─────────┴────────────────┴────────────────────┴───────────────────┴──────────┤
│                          React Query Hook Layer  (NEW)                       │
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐ │
│  │ useModules  │ │ useModule    │ │  useProfile  │ │ useCertificates      │ │
│  │ useDashboard│ │ useSignedUrl │ │  useTeamRank │ │ useSafetyReferences  │ │
│  │             │ │              │ │              │ │ useEmergencyContacts  │ │
│  └──────┬──────┘ └──────┬───────┘ └──────┬───────┘ └──────────┬───────────┘ │
│         │               │                 │                     │             │
├─────────┴───────────────┴─────────────────┴─────────────────────┴────────────┤
│                          Mutation Hook Layer  (NEW)                          │
│  ┌──────────────────┐ ┌─────────────────┐ ┌──────────────┐ ┌──────────────┐ │
│  │ useSubmitQuiz    │ │ useSubmitForm   │ │ useSubmit    │ │ useReportIn  │ │
│  │ useUpdateProgress│ │ useUploadImage  │ │ Incident     │ │ cident       │ │
│  └──────┬───────────┘ └─────────┬───────┘ └──────┬───────┘ └──────┬───────┘ │
│         │                       │                  │                │         │
├─────────┴───────────────────────┴──────────────────┴────────────────┴─────────┤
│                          API Client Layer  (NEW)                             │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  src/lib/api-client.ts  — Axios instance with base URL + interceptors  │  │
│  │                                                                        │  │
│  │  Request interceptor:  attach Bearer token from memory store           │  │
│  │  Response interceptor: 401 → refresh token → retry → redirect /       │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────────────────────┤
│                          Auth State Layer  (NEW)                             │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  src/lib/auth.ts  — In-memory access token + localStorage refresh      │  │
│  │  src/contexts/AuthContext.tsx  — isAuthenticated, user, logout, login  │  │
│  │  src/components/ProtectedRoute.tsx  — redirect wrapper for routes      │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────────────────────┤
│                       Type Transformation Layer  (NEW)                       │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  src/types/api.ts  — Raw API response shapes (as-received)             │  │
│  │  src/lib/transformers.ts  — API shape → existing UI type shape         │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────────────────────┤
│                          Existing Component Layer (unchanged)                │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────────┐    │
│  │ VideoPlayer  │ │ ModuleQuiz   │ │ ModuleForm   │ │ IncidentReport   │    │
│  │ ModuleCard   │ │ AppLayout    │ │ ProgressRing │ │ Form             │    │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────────┘    │
└────────────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Status |
|-----------|----------------|--------|
| `src/lib/api-client.ts` | Axios instance, base URL, auth headers, 401 refresh | NEW |
| `src/lib/auth.ts` | Token store (memory + localStorage), refresh logic | NEW |
| `src/types/api.ts` | Raw API response type definitions | NEW |
| `src/lib/transformers.ts` | Map API shapes to UI types | NEW |
| `src/contexts/AuthContext.tsx` | Auth state, user identity, login/logout actions | NEW |
| `src/components/ProtectedRoute.tsx` | Redirect unauthenticated users to `/` | NEW |
| `src/hooks/useModules.ts` | Fetch paginated module list (React Query) | NEW |
| `src/hooks/useModule.ts` | Fetch single module detail with signed URL resolution | NEW |
| `src/hooks/useDashboard.ts` | Fetch profile + team ranking + active modules | NEW |
| `src/hooks/useProfile.ts` | Fetch user profile | NEW |
| `src/hooks/useCertificates.ts` | Fetch certificates list | NEW |
| `src/hooks/useSafetyData.ts` | Fetch references, documents, emergency contacts | NEW |
| `src/hooks/mutations/*.ts` | Submit quiz, form, incident, progress updates | NEW |
| Pages (`DashboardPage`, etc.) | Replace `mockData` imports with React Query hooks | MODIFIED |
| `LoginPage` | Replace magic link mock with OTP send + verify flow | MODIFIED |
| `ModuleForm` | Replace setTimeout submit with `useSubmitForm` mutation | MODIFIED |
| `IncidentReportForm` | Replace setTimeout submit with `useReportIncident` mutation | MODIFIED |
| `ModuleDetailPage` | Replace `mockModules.find()` with `useModule` hook | MODIFIED |
| `src/data/mockData.ts` | Deleted entirely | DELETED |
| `App.tsx` | Add `AuthProvider`, `ProtectedRoute` wrappers, LoginPage route | MODIFIED |

---

## Recommended Project Structure

```
src/
├── lib/
│   ├── api-client.ts        # Axios instance — single source for all API calls
│   ├── auth.ts              # Token store, refresh logic (no React — pure TS)
│   ├── transformers.ts      # API shape → UI type mapping functions
│   └── utils.ts             # Existing cn() utility (unchanged)
│
├── types/
│   ├── training.ts          # Existing UI types (mostly unchanged)
│   └── api.ts               # Raw API response types (NEW)
│
├── contexts/
│   └── AuthContext.tsx      # Auth state, user, login, logout
│
├── hooks/
│   ├── queries/
│   │   ├── useModules.ts        # GET /training/modules (paginated)
│   │   ├── useModule.ts         # GET /training/modules/:id
│   │   ├── useModuleSignedUrl.ts # GET signed URL for video/PDF
│   │   ├── useProfile.ts        # GET /users/me
│   │   ├── useTeamRanking.ts    # GET /users/me/ranking (or dashboard endpoint)
│   │   ├── useCertificates.ts   # GET /certificates
│   │   └── useSafetyData.ts     # GET references, documents, emergency contacts
│   │
│   ├── mutations/
│   │   ├── useAuthOtp.ts        # POST OTP send + verify
│   │   ├── useUpdateProgress.ts # POST /modules/:id/progress (debounced)
│   │   ├── useStartModule.ts    # POST /modules/:id/start
│   │   ├── useSubmitQuiz.ts     # POST /modules/:id/quiz-submit
│   │   ├── useSubmitForm.ts     # POST multipart form submission
│   │   ├── useUploadImage.ts    # POST multipart image upload
│   │   └── useReportIncident.ts # POST /incidents (multipart)
│   │
│   ├── use-mobile.tsx       # Existing (unchanged)
│   └── use-toast.ts         # Existing (unchanged)
│
├── components/
│   ├── ProtectedRoute.tsx   # NEW — auth guard wrapper
│   ├── LoadingScreen.tsx    # NEW — full-page loading state
│   ├── ErrorBoundary.tsx    # NEW — query error boundary
│   │   ... (all existing components unchanged)
│
├── pages/
│   │   ... (existing pages, updated to use hooks instead of mockData)
│
└── data/
    └── mockData.ts          # DELETED at end of milestone
```

### Structure Rationale

- **`lib/api-client.ts` as singleton:** All HTTP calls go through one Axios instance. The interceptors live here — one place to change base URL, auth headers, or 401 handling.
- **`lib/auth.ts` decoupled from React:** Token storage and refresh logic are plain TypeScript, not components or hooks. This lets the Axios interceptor call refresh without React context.
- **`hooks/queries/` and `hooks/mutations/` split:** Queries (reads) and mutations (writes) have different lifecycle patterns. Separating them avoids the temptation to mix reading and writing in the same hook.
- **`types/api.ts` separate from `types/training.ts`:** The API shapes differ from UI types (integer IDs, `responses` key, multi-step module structure). Keeping them separate makes the transformation explicit.
- **Transformers as pure functions in `lib/transformers.ts`:** Testable without React, easy to change when the API contract evolves, and clearly isolated from rendering logic.

---

## Architectural Patterns

### Pattern 1: Axios Instance as the Single API Gateway

**What:** One shared `axios.create()` instance exported from `src/lib/api-client.ts`. Every API call in every hook imports and uses this instance — never `fetch` or a second axios instance.

**When to use:** Always. No exceptions for the API integration milestone.

**Trade-offs:** Slight coupling to Axios over fetch, but the interceptor mechanism is the primary justification. Fetch interceptors require wrapper functions that are harder to reason about in a team setting.

**Example:**
```typescript
// src/lib/api-client.ts
import axios from 'axios';
import { getAccessToken, refreshAccessToken, clearTokens } from './auth';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh on 401, retry once, redirect to / on failure
let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = [];

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const newToken = await refreshAccessToken();
        failedQueue.forEach(({ resolve }) => resolve(newToken));
        failedQueue = [];
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch {
        failedQueue.forEach(({ reject }) => reject(error));
        failedQueue = [];
        clearTokens();
        window.location.href = '/';
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);
```

### Pattern 2: In-Memory Access Token, localStorage Refresh Token

**What:** Store the access token in a module-scoped variable in `src/lib/auth.ts` (not localStorage, not React state). Store only the refresh token in `localStorage`. On app load, attempt a silent refresh to restore session.

**When to use:** JWT access tokens are short-lived (minutes). localStorage access tokens are readable by any JS on the page (XSS risk). httpOnly cookies aren't available without backend CORS cookie setup.

**Trade-offs:** The in-memory token is lost on browser tab close but the refresh token restores it. This is the standard SPA auth pattern for JWT without httpOnly cookies.

**Example:**
```typescript
// src/lib/auth.ts
const REFRESH_KEY = 'aces_refresh_token';
let _accessToken: string | null = null;

export function setTokens(access: string, refresh: string) {
  _accessToken = access;
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function getAccessToken(): string | null {
  return _accessToken;
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function clearTokens() {
  _accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
}

export async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token');
  // Direct axios call, NOT through apiClient (would cause loop)
  const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, {
    refresh_token: refreshToken,
  });
  setTokens(data.access_token, data.refresh_token); // rotation
  return data.access_token;
}
```

### Pattern 3: Type Transformation at the Hook Boundary

**What:** API responses use `api.ts` types. Transformation happens inside the `select` option of `useQuery`, or in a dedicated `transformers.ts` function called before returning data. Pages and components only ever see `training.ts` types.

**When to use:** The ACETrakx API returns shapes that differ from what existing components expect. Integer IDs vs string IDs, `responses` key vs `formData`, multi-step module structure vs flat `TrainingModule`. The transformer is the contract between API reality and UI expectations.

**Trade-offs:** Extra code, but prevents API shape changes from rippling into every component. The transformer is the single change point when the API evolves.

**Example:**
```typescript
// src/lib/transformers.ts
import type { ApiModuleListItem } from '@/types/api';
import type { TrainingModule } from '@/types/training';

export function transformModuleListItem(item: ApiModuleListItem): TrainingModule {
  return {
    id: String(item.id),                    // API: integer → UI: string
    title: item.title,
    description: item.description ?? '',
    duration: item.estimated_duration ?? '',
    status: item.assignment_status,          // API key differs
    progress: item.completion_percentage,    // API key differs
    dueDate: item.due_date ?? undefined,
    category: item.category_name,
    contentType: resolveContentType(item),   // logic to derive from steps
    questionsCount: item.quiz_questions_count ?? 0,
  };
}
```

### Pattern 4: Signed URL Query with Short staleTime

**What:** Video and PDF signed URLs expire (typically 5–15 minutes). Use a dedicated `useModuleSignedUrl(moduleId)` hook with `staleTime` set to just under the URL TTL. Do not pass the signed URL directly as a prop to `VideoPlayer` until the query resolves.

**When to use:** Whenever the API returns time-limited signed URLs for content delivery. Fetching a stale signed URL will result in a 403, which is a confusing error for users.

**Trade-offs:** An extra request before playback starts (300–500ms latency). The alternative — caching for too long — causes silent 403 playback failures.

**Example:**
```typescript
// src/hooks/queries/useModuleSignedUrl.ts
export function useModuleSignedUrl(moduleId: string) {
  return useQuery({
    queryKey: ['module-signed-url', moduleId],
    queryFn: () => apiClient.get(`/training/modules/${moduleId}/signed-url`).then(r => r.data),
    staleTime: 4 * 60 * 1000,   // 4 minutes — under typical 5-minute TTL
    gcTime: 5 * 60 * 1000,      // allow 1-minute grace
    enabled: !!moduleId,
  });
}
```

### Pattern 5: Debounced Progress Reporting Mutation

**What:** The `VideoPlayer` fires `onProgress` callbacks frequently during playback. Do not call `POST /modules/:id/progress` on every callback. Debounce updates so they fire at most every 10 seconds, and only when the percentage has changed by 5+ points.

**When to use:** Any progress tracking fired from a time-based event stream (video playback, scroll position, etc.).

**Trade-offs:** Adds complexity in the hook but saves potentially hundreds of unnecessary API calls per viewing session.

**Example:**
```typescript
// src/hooks/mutations/useUpdateProgress.ts
const debouncedUpdate = useRef(
  debounce((moduleId: string, progress: number) => {
    mutation.mutate({ moduleId, progress });
  }, 10_000) // fire at most every 10 seconds
).current;

// In ModuleDetailPage:
<VideoPlayer
  onProgress={(percent) => {
    setVideoProgress(percent);
    if (Math.abs(percent - lastReported.current) >= 5) {
      lastReported.current = percent;
      debouncedUpdate(module.id, percent);
    }
  }}
/>
```

### Pattern 6: Multipart Upload for Form Images and Incident Photos

**What:** The API expects `multipart/form-data` for image uploads, not base64. Use a two-step flow: collect `File` objects from `<input type="file">`, upload each via a dedicated mutation, receive back the server-side file key, then include that key in the main form/incident submission.

**When to use:** `ModuleForm` (image fields) and `IncidentReportForm` (photo attachments).

**Trade-offs:** Two API calls instead of one, but required by the API contract. Also prevents base64 payload bloat (a 2MB photo becomes ~2.7MB as base64).

**Example:**
```typescript
// src/hooks/mutations/useUploadImage.ts
export function useUploadImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await apiClient.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.key as string; // server returns storage key
    },
  });
}
```

---

## Data Flow

### Authentication Flow (OTP)

```
LoginPage (phone entry)
    ↓
useAuthOtp.sendOtp({ phone }) — POST /auth/otp/send
    ↓
LoginPage shows OTP input (input-otp component already in package.json)
    ↓
useAuthOtp.verifyOtp({ phone, code }) — POST /auth/otp/verify
    ↓
Response: { access_token, refresh_token, user }
    ↓
setTokens(access, refresh) — stored in auth.ts
AuthContext.setUser(user)
    ↓
navigate('/dashboard')
```

### Module List Flow (TrainingPage / DashboardPage)

```
Page mounts
    ↓
useModules({ status, search, page }) — GET /training/modules?status=...&page=...
    ↓
React Query checks cache
    ↓ (cache miss or stale)
apiClient.get('/training/modules') — Bearer token attached by interceptor
    ↓
Response: { data: ApiModuleListItem[], links, meta }
    ↓
select: items.map(transformModuleListItem) — transforms to TrainingModule[]
    ↓
Page renders ModuleCard[] with UI types (unchanged component interface)
```

### Module Detail Flow (ModuleDetailPage)

```
ModuleDetailPage mounts with useParams({ id })
    ↓
useModule(id) — GET /training/modules/:id
    ↓
Response: ApiModuleDetail with steps array
    ↓
transformModuleDetail(detail) → TrainingModule
    ↓
If contentType === 'video' or 'pdf':
  useModuleSignedUrl(id) — fetches fresh signed URL
  VideoPlayer or PDF viewer receives signed URL
    ↓
User watches video → onProgress → debounced useUpdateProgress mutation
    ↓
onEnded → useStartModule mutation (if status was 'pending')
    ↓
User takes quiz → answers collected in local state
    ↓
useSubmitQuiz({ moduleId, answers }) — POST /modules/:id/quiz-submit
    ↓
Response: { passed: true, score, total }
    ↓
If passed: invalidate useModule query, show certificate
If failed: reset quiz local state, show retry
```

### Form Submission Flow (ModuleDetailPage → ModuleForm)

```
User fills form fields
    ↓
Image fields: File objects collected locally
    ↓
On submit: useUploadImage.mutateAsync(file) per image — POST /uploads
    ↓
Collect file keys from upload responses
    ↓
useSubmitForm({ moduleId, formId, responses, fileKeys })
  — POST /training/modules/:id/steps/:stepId/responses (multipart)
    ↓
On success: invalidate useModule query
    ↓
ModuleForm renders success state (unchanged from current behavior)
```

### State Management Summary

```
Auth State (AuthContext)
    ↓ (provides: user, isAuthenticated, logout)
Pages consume via useAuth()

Server State (React Query Cache)
    ↓ (provides: modules, profile, certificates, safety data)
Pages consume via domain hooks (useModules, useProfile, etc.)

Local UI State (useState in pages/components)
    ↓ (provides: videoProgress, showQuiz, showForm, etc.)
Stays in components — not moved to global state
```

---

## Integration Points

### New vs Modified vs Deleted

| File | Status | Change |
|------|--------|--------|
| `src/lib/api-client.ts` | NEW | Axios instance, interceptors |
| `src/lib/auth.ts` | NEW | Token management, refresh logic |
| `src/lib/transformers.ts` | NEW | API → UI type mapping |
| `src/types/api.ts` | NEW | Raw API response types |
| `src/contexts/AuthContext.tsx` | NEW | Auth state provider |
| `src/components/ProtectedRoute.tsx` | NEW | Auth guard wrapper |
| `src/hooks/queries/*.ts` | NEW | All read hooks |
| `src/hooks/mutations/*.ts` | NEW | All write hooks |
| `App.tsx` | MODIFIED | Add AuthProvider, ProtectedRoute, /login route |
| `src/pages/LoginPage.tsx` | MODIFIED | OTP flow instead of magic link mock |
| `src/pages/DashboardPage.tsx` | MODIFIED | Replace mockData imports with hooks |
| `src/pages/TrainingPage.tsx` | MODIFIED | Replace mockData with useModules hook |
| `src/pages/ModuleDetailPage.tsx` | MODIFIED | Replace mockModules.find() with useModule |
| `src/pages/ProfilePage.tsx` | MODIFIED | Replace mockUser/mockCertificates with hooks |
| `src/pages/SafetyPage.tsx` | MODIFIED | Replace safetyReferences with useSafetyData |
| `src/components/ModuleForm.tsx` | MODIFIED | Replace setTimeout with useSubmitForm mutation |
| `src/components/IncidentReportForm.tsx` | MODIFIED | Replace setTimeout with useReportIncident mutation |
| `src/data/mockData.ts` | DELETED | Removed after all pages migrated |

### Build Order (Dependency-Ordered)

The integration has clear dependencies. Build in this order:

**Phase 1: Foundation (no UI changes)**
1. `src/types/api.ts` — Define raw API shapes from the OpenAPI spec
2. `src/lib/auth.ts` — Token store (depends on nothing)
3. `src/lib/api-client.ts` — Axios instance (depends on `auth.ts`)
4. `src/lib/transformers.ts` — Mapping functions (depends on `types/api.ts` and `types/training.ts`)
5. `src/contexts/AuthContext.tsx` — Auth context (depends on `auth.ts`, `api-client.ts`)

**Phase 2: Auth flow**
6. `src/hooks/mutations/useAuthOtp.ts` — OTP send + verify
7. `src/pages/LoginPage.tsx` — Replace mock with OTP flow
8. `src/components/ProtectedRoute.tsx` — Guard wrapper
9. `App.tsx` — Add AuthProvider + ProtectedRoute to routes

**Phase 3: Read hooks (can be built in parallel per domain)**
10. `src/hooks/queries/useProfile.ts` + `src/hooks/queries/useTeamRanking.ts`
11. `src/hooks/queries/useModules.ts`
12. `src/hooks/queries/useModule.ts`
13. `src/hooks/queries/useModuleSignedUrl.ts`
14. `src/hooks/queries/useCertificates.ts`
15. `src/hooks/queries/useSafetyData.ts`

**Phase 4: Write hooks**
16. `src/hooks/mutations/useStartModule.ts`
17. `src/hooks/mutations/useUpdateProgress.ts` (with debounce)
18. `src/hooks/mutations/useSubmitQuiz.ts`
19. `src/hooks/mutations/useUploadImage.ts`
20. `src/hooks/mutations/useSubmitForm.ts`
21. `src/hooks/mutations/useReportIncident.ts`

**Phase 5: Page migration (each page can be its own plan)**
22. `DashboardPage.tsx` — profile + team ranking + modules
23. `TrainingPage.tsx` — paginated modules with filters
24. `ModuleDetailPage.tsx` — module detail + signed URL + completion
25. `ProfilePage.tsx` — profile + certificates
26. `SafetyPage.tsx` + `IncidentReportForm.tsx`

**Phase 6: Cleanup**
27. Delete `src/data/mockData.ts`
28. Remove unused `TrainingModule` fields that the API doesn't provide (`isDownloaded`)

---

## External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| ACETrakx Mobile API | Axios + React Query | JWT Bearer, multipart for uploads |
| HLS CDN (signed URLs) | Direct URL → VideoPlayer | Fetch URL via API, pass to HLS.js |
| SMS OTP (Twilio via backend) | Fire-and-forget POST | Frontend doesn't call Twilio directly |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| AuthContext ↔ api-client | `auth.ts` module (not React) | Interceptor calls `getAccessToken()` synchronously — no context needed |
| Pages ↔ components | Props (unchanged) | Components don't know about API — pages pass data down |
| Query hooks ↔ api-client | Direct import | Each hook imports `apiClient` directly, not through context |
| Mutation hooks ↔ query cache | `queryClient.invalidateQueries()` | After mutation success, invalidate related read queries |

---

## Anti-Patterns

### Anti-Pattern 1: Calling API from Components

**What people do:** Import `apiClient` directly inside a component like `ModuleForm` or `VideoPlayer` and call it from a `useEffect`.

**Why it's wrong:** Components become untestable in isolation, loading/error state is duplicated, and the component now has two responsibilities. The existing components have clean prop APIs — preserve them.

**Do this instead:** Keep all API calls in hooks under `src/hooks/`. Pass data to components as props. Lift mutations to the page level and pass handlers down.

### Anti-Pattern 2: Storing the Access Token in localStorage

**What people do:** `localStorage.setItem('accessToken', token)` because it's simple.

**Why it's wrong:** localStorage is readable by any JavaScript on the page. Any XSS vulnerability in a dependency exposes the token. Access tokens are short-lived specifically to limit this risk — defeating that by persisting them removes the benefit.

**Do this instead:** Store the access token in a module variable (`let _accessToken`). Store only the refresh token in localStorage. On app load, call the refresh endpoint silently to restore the session.

### Anti-Pattern 3: Passing Video URLs Directly as Props Without Checking TTL

**What people do:** Store the signed video URL from the module detail response in React state and pass it to `VideoPlayer`. The URL works on first load but expires after 5–15 minutes.

**Why it's wrong:** Users watching long videos on slow connections or who pause and resume later will get a 403 mid-playback. HLS.js will fail silently or show a confusing network error.

**Do this instead:** Use `useModuleSignedUrl` with a short `staleTime`. This hook re-fetches automatically before the URL expires. Pass the signed URL to `VideoPlayer` only when the query has data.

### Anti-Pattern 4: Fetching All Modules for Dashboard and Training Separately

**What people do:** Create separate React Query keys for "dashboard modules" (active only) and "training page modules" (all). Both fetch from `/training/modules` but with different query params, resulting in two network requests on first load when a user navigates between pages.

**Why it's wrong:** Wasted bandwidth, doubled loading states, and stale cache entries.

**Do this instead:** Use a shared query key structure: `['modules', { status: 'active' }]` and `['modules', { status: 'all' }]`. React Query deduplicates in-flight requests with the same key. Dashboard can set `staleTime` high so it uses the cache when the user returns from TrainingPage.

### Anti-Pattern 5: Mutating and Invalidating in useEffect

**What people do:** Call `queryClient.invalidateQueries()` inside a `useEffect` that watches `mutationResult.isSuccess`.

**Why it's wrong:** Race conditions, stale closures, and double-firing are common. The `onSuccess` option of `useMutation` is the correct lifecycle hook for post-mutation side effects.

**Do this instead:**
```typescript
useMutation({
  mutationFn: submitQuiz,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['module', moduleId] });
    queryClient.invalidateQueries({ queryKey: ['certificates'] });
  },
});
```

---

## QueryClient Configuration

Set these defaults in `App.tsx` when creating the `QueryClient`:

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,   // 5 minutes — modules list doesn't change constantly
      gcTime: 10 * 60 * 1000,     // 10 minutes cache lifetime
      retry: (failureCount, error) => {
        // Don't retry 401 or 403 — auth errors should propagate
        if (error?.response?.status === 401 || error?.response?.status === 403) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false, // Construction workers on mobile — don't burn data on focus
    },
  },
});
```

---

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Single user (dev) | Current approach is correct — no changes needed |
| 100 concurrent users | Standard setup — React Query cache prevents redundant calls per session |
| Pagination | `useModules` should support `useInfiniteQuery` if the list grows beyond ~50 modules per user; for now `useQuery` with page params is sufficient given the crew member scope |
| Signed URL refresh | If TTLs drop below 2 minutes, switch to fetching fresh URL on every playback resume event rather than by staleTime |

---

## Sources

- [TanStack Query v5 — useQuery reference](https://tanstack.com/query/v5/docs/framework/react/reference/useQuery)
- [TanStack Query v5 — Infinite Queries](https://tanstack.com/query/v5/docs/framework/react/guides/infinite-queries)
- [Refreshing auth token in TanStack Query](https://akhilaariyachandra.com/blog/refreshing-an-authentication-in-token-in-tanstack-query)
- [React Query Auth Token Refresh patterns](https://elazizi.com/posts/react-query-auth-token-refresh/)
- [Efficient Refresh Token with React Query and Axios](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d)
- [React Query + Axios Interceptors JWT Auth 2025](https://codevoweb.com/react-query-context-api-axios-interceptors-jwt-auth/)

---

*Architecture research for: ACETrakx Mobile API integration into React/TypeScript/Vite SPA*
*Researched: 2026-02-25*
