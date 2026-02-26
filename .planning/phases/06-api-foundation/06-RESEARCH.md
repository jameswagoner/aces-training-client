# Phase 6: API Foundation - Research

**Researched:** 2026-02-25
**Domain:** Axios HTTP client with JWT interceptors, token storage, API type definitions, response transformers, query key hierarchy, and Vite dev proxy
**Confidence:** HIGH

## Summary

Phase 6 builds the API client infrastructure that every subsequent phase depends on. No UI changes occur in this phase -- the deliverables are pure TypeScript modules that sit between the existing page/component layer and the ACETrakx backend API. The phase produces six files: an Axios instance with request/response interceptors (`api-client.ts`), a token store (`auth.ts`), raw API response types (`api.ts`), transformer functions (`transformers.ts`), a query key factory (`query-keys.ts`), and a Vite dev proxy configuration update.

The critical technical challenge is the concurrent 401 refresh race condition. When the access token expires, multiple React Query requests fire simultaneously (dashboard loads profile, modules, certificates, team ranking). All receive 401 at the same time. Without a request queue in the Axios response interceptor, multiple refresh calls race against each other. The ACETrakx backend rotates refresh tokens on use, so only the first refresh succeeds -- subsequent calls fail with an already-consumed token and force-logout a user who had a valid session. The queue pattern (`isRefreshing` flag + `failedQueue` array) must be implemented before any authenticated endpoint is wired in later phases.

The secondary challenge is the type shape mismatch between existing UI types (`src/types/training.ts`) and what the API actually returns. The API uses integer IDs (not strings), snake_case keys (not camelCase), paginated envelopes (`{ data, links, meta }` not flat arrays), and different field names (`responses` not `formData`, `occurred_at` not `date` + `time`). A transformer layer that maps raw API shapes to existing UI types must be established in this phase so that pages and components continue to receive the types they already depend on.

**Primary recommendation:** Install axios, create the api-client with both interceptors (request for JWT attach, response for 401 refresh with queue), define raw API types from the OpenAPI spec, write transformer functions, establish the query key hierarchy, and configure the Vite dev proxy. Do not touch any pages or components.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | Axios HTTP client configured with base URL from environment variable | Axios instance pattern in `src/lib/api-client.ts` with `baseURL: import.meta.env.VITE_API_BASE_URL`. Vite requires `VITE_` prefix for client-side env vars. Verified against Vite docs. |
| AUTH-02 | Request interceptor attaches JWT bearer token to every authenticated request | Axios request interceptor calls `getAccessToken()` from `auth.ts` (module-scoped variable) and sets `Authorization: Bearer {token}` header. Synchronous access -- no React context needed. |
| AUTH-03 | Response interceptor detects 401 and triggers token refresh with concurrent request queue | Axios response interceptor with `isRefreshing` flag + `failedQueue` array. Only one refresh call fires; all queued requests retry with the new token. Verified pattern from multiple sources. Critical for ACETrakx's rotate-on-use refresh token behavior. |
| AUTH-04 | Access token stored in memory (module-scoped variable), refresh token in localStorage | `auth.ts` exports `getAccessToken()`, `setTokens()`, `clearTokens()`, `refreshAccessToken()`. Access token in `let _accessToken: string | null`. Refresh token in `localStorage` under `aces_refresh_token` key. Refresh call uses bare `axios.post()`, NOT the intercepted `apiClient` (avoids infinite loop). |
| AUTH-05 | API response type definitions created matching ACETrakx OpenAPI spec shapes | `src/types/api.ts` defines raw API types: `ApiPaginatedResponse<T>`, `ApiModuleListItem`, `ApiModuleDetail`, `ApiUserProfile`, `ApiCertificate`, `ApiAuthResponse`, etc. Integer IDs, snake_case fields, paginated envelopes. |
| AUTH-06 | Transformer functions convert API response shapes to existing UI types | `src/lib/transformers.ts` with pure functions: `transformModuleListItem()`, `transformModuleDetail()`, `transformUserProfile()`, `transformCertificate()`. Convert integer IDs to strings, snake_case to camelCase, unwrap paginated data. Run inside React Query `select` or in hook return. |
| AUTH-07 | Centralized query key hierarchy defined for all API endpoints | `src/lib/query-keys.ts` exporting a `queryKeys` object with factory functions: `modules.all()`, `modules.list(params)`, `modules.detail(id)`, `user.profile()`, `user.ranking()`, `certificates.all()`, `safety.all()`, etc. TanStack Query v5 prefix matching enables `invalidateQueries({ queryKey: queryKeys.modules.all() })` to invalidate all module queries. |
| AUTH-08 | Vite dev proxy configured for API requests during development | `server.proxy` in `vite.config.ts` forwarding `/api` to the backend URL. `changeOrigin: true` for cross-origin. Only active during `npm run dev`. Production requires CORS headers on the Laravel backend. |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| axios | 1.13.5 | HTTP client with request/response interceptors | First-class interceptor mechanism for JWT bearer attach (request) and 401 refresh-retry (response). The concurrent refresh queue pattern is extensively documented with axios. Ships its own TypeScript types since v1.0 -- no `@types/axios` needed. 11.7KB gzipped. |
| @tanstack/react-query | 5.83.0+ (existing) | Server state, caching, query key management | Already installed but minimally used. v5 uses `placeholderData: keepPreviousData` (imported function) for pagination. Prefix-matching `invalidateQueries` enables hierarchical cache invalidation. This phase activates it with proper defaults. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None required | -- | Token storage | Access token in module-scoped variable (`let _accessToken`). Refresh token in `localStorage`. No library needed. |
| None required | -- | Query key factory | Hand-rolled `queryKeys` object with factory functions. The `@lukemorales/query-key-factory` library exists but adds unnecessary abstraction for this project's straightforward key hierarchy. |
| None required | -- | Case conversion | Transformer functions in `transformers.ts` handle snake_case to camelCase explicitly per field. Auto-conversion libraries like `humps` or `axios-case-converter` are fragile -- they convert ALL keys including ones that should remain unchanged (e.g., `field_key` in FormField which is already snake_case in the UI type). |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| axios | Native `fetch` | fetch has no interceptor mechanism. Replicating request/response interception with concurrent refresh queue requires 80-120 lines of boilerplate. The community pattern for React + TanStack Query + JWT refresh is overwhelmingly documented with axios. |
| axios | `ky` (~3KB fetch wrapper) | ky has hook-based interceptors. Valid if bundle size is critical. However, less community documentation for the concurrent 401 refresh queue pattern. |
| Hand-rolled `queryKeys` object | `@lukemorales/query-key-factory` | Library adds TypeScript inference for query keys. Overkill for ~15 query keys. Plain object with `as const` tuples is sufficient and dependency-free. |
| Explicit per-field transformers | `humps` / `axios-case-converter` | Auto-conversion converts ALL keys globally, including `field_key` (already snake_case in `FormField` UI type). Breaks existing type contracts. Per-field explicit mapping is safer and more transparent. |

**Installation:**

```bash
npm install axios@^1.13.5
```

No additional dev dependencies. Axios ships bundled TypeScript definitions.

## Architecture Patterns

### Recommended Project Structure

```
src/
  lib/
    api-client.ts        # Axios instance + interceptors (single gateway for all API calls)
    auth.ts              # Token store: getAccessToken, setTokens, clearTokens, refreshAccessToken
    transformers.ts      # API shape -> UI type mapping functions (pure, no React)
    query-keys.ts        # Centralized query key hierarchy for TanStack Query
    utils.ts             # Existing cn() utility (unchanged)

  types/
    training.ts          # Existing UI types (unchanged in this phase)
    api.ts               # Raw API response types matching ACETrakx OpenAPI spec

  # NOT created in this phase (created in Phase 7+):
  # contexts/AuthContext.tsx
  # components/ProtectedRoute.tsx
  # hooks/queries/*.ts
  # hooks/mutations/*.ts
```

### Pattern 1: Axios Instance as Single API Gateway

**What:** One shared `axios.create()` instance exported from `src/lib/api-client.ts`. Every API call in the entire app imports and uses this instance. Never use raw `axios.get()` or `fetch()` in components or hooks.

**When to use:** Always. No exceptions during the v2.0 milestone.

**Example:**

```typescript
// src/lib/api-client.ts
import axios from 'axios';
import { getAccessToken, refreshAccessToken, clearTokens } from './auth';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  timeout: 30_000,
});
```

Source: [axios npm documentation](https://www.npmjs.com/package/axios), verified v1.13.5

### Pattern 2: Request Interceptor for JWT Bearer Token

**What:** Attach the JWT access token to every outgoing request via the `Authorization` header. The token is read synchronously from a module-scoped variable in `auth.ts` -- no async operation, no React context dependency.

**When to use:** Automatically on every request through `apiClient`.

**Example:**

```typescript
// In api-client.ts
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

Source: [axios interceptors documentation](https://github.com/axios/axios#interceptors)

### Pattern 3: Response Interceptor with Concurrent 401 Refresh Queue

**What:** When a 401 response arrives, trigger a single token refresh call. If multiple requests receive 401 simultaneously (common on page mount when the access token has just expired), queue subsequent requests and retry them all after the single refresh completes.

**When to use:** Automatically on every 401 response.

**Why the queue matters:** Without `failedQueue`, if four requests fire simultaneously and all get 401, four concurrent refresh calls race. The ACETrakx backend rotates the refresh token on use, so only the first refresh succeeds. The remaining three receive 401 back with an already-consumed token, and the user is force-logged out despite having a valid session.

**Example:**

```typescript
// In api-client.ts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue this request -- it will be retried after the in-flight refresh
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
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearTokens();
        window.location.href = '/';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

Source: [Efficient Refresh Token with React Query and Axios](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d), [Bulletproofing React App JWT Refresh Across Parallel Mutations](https://medium.com/@darius-marlowe/bulletproofing-your-react-app-handling-jwt-refresh-tokens-across-parallel-mutations-without-race-4c0fce9d6cbd)

### Pattern 4: In-Memory Access Token, localStorage Refresh Token

**What:** Store the access token in a module-scoped variable (plain TypeScript, not React state). Store the refresh token in `localStorage`. The refresh function calls bare `axios.post()` directly -- NOT through `apiClient` -- to avoid triggering the 401 interceptor loop.

**When to use:** Always for this project. The access token is short-lived (~15 min). The refresh token survives page reload.

**Example:**

```typescript
// src/lib/auth.ts
import axios from 'axios';

const REFRESH_KEY = 'aces_refresh_token';
let _accessToken: string | null = null;

export function getAccessToken(): string | null {
  return _accessToken;
}

export function setTokens(access: string, refresh: string) {
  _accessToken = access;
  localStorage.setItem(REFRESH_KEY, refresh);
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

  // CRITICAL: Use bare axios, NOT apiClient -- apiClient would trigger
  // the 401 interceptor if this refresh call itself fails, causing an infinite loop
  const { data } = await axios.post(
    `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
    { refresh_token: refreshToken }
  );

  // ACETrakx rotates refresh tokens -- store the new one
  setTokens(data.access_token, data.refresh_token);
  return data.access_token;
}
```

Source: [JWT Storage Security -- Descope](https://www.descope.com/blog/post/developer-guide-jwt-storage), [OWASP-aligned JWT storage](https://workos.com/blog/secure-jwt-storage)

### Pattern 5: Query Key Hierarchy with Factory Functions

**What:** A centralized `queryKeys` object that produces typed query key tuples. TanStack Query v5 uses prefix matching: `invalidateQueries({ queryKey: ['modules'] })` invalidates `['modules']`, `['modules', { page: 1 }]`, and `['modules', '5']` alike.

**When to use:** Every `useQuery`, `useMutation`, and `invalidateQueries` call references this object. Never construct query keys inline.

**Example:**

```typescript
// src/lib/query-keys.ts
export const queryKeys = {
  modules: {
    all: () => ['modules'] as const,
    list: (params?: { page?: number; status?: string }) =>
      ['modules', 'list', params] as const,
    detail: (id: string) => ['modules', 'detail', id] as const,
    signedUrl: (id: string, type: 'video' | 'pdf') =>
      ['modules', 'signed-url', id, type] as const,
  },
  user: {
    all: () => ['user'] as const,
    profile: () => ['user', 'profile'] as const,
    ranking: () => ['user', 'ranking'] as const,
  },
  certificates: {
    all: () => ['certificates'] as const,
    list: (params?: { page?: number }) =>
      ['certificates', 'list', params] as const,
  },
  safety: {
    all: () => ['safety'] as const,
    references: () => ['safety', 'references'] as const,
    documents: () => ['safety', 'documents'] as const,
    emergencyContacts: () => ['safety', 'emergency-contacts'] as const,
  },
} as const;
```

Source: [TanStack Query v5 -- Query Invalidation](https://tanstack.com/query/v5/docs/react/guides/query-invalidation), [Query Keys docs](https://tanstack.com/query/v5/docs/react/guides/query-keys)

### Pattern 6: Type Transformers at the API Boundary

**What:** Pure functions in `transformers.ts` that map raw API response shapes (`api.ts` types) to existing UI types (`training.ts` types). These run inside React Query hooks before data reaches components.

**When to use:** Every API response that differs from existing UI types. In this project, that is every endpoint.

**Example:**

```typescript
// src/lib/transformers.ts
import type { ApiModuleListItem, ApiPaginatedResponse } from '@/types/api';
import type { TrainingModule } from '@/types/training';

export function transformModuleListItem(item: ApiModuleListItem): TrainingModule {
  return {
    id: String(item.id),                        // API: integer -> UI: string
    title: item.title,
    description: item.description ?? '',
    duration: item.estimated_duration ?? '',
    status: item.assignment_status,              // API: assignment_status -> UI: status
    progress: item.completion_percentage ?? 0,   // API: completion_percentage -> UI: progress
    dueDate: item.due_date ?? undefined,
    category: item.category_name ?? '',
    contentType: item.content_type,
    questionsCount: item.quiz_questions_count ?? 0,
  };
}

export function transformPaginatedModules(
  response: ApiPaginatedResponse<ApiModuleListItem>
): { modules: TrainingModule[]; meta: ApiPaginatedResponse<unknown>['meta'] } {
  return {
    modules: response.data.map(transformModuleListItem),
    meta: response.meta,
  };
}
```

### Pattern 7: Vite Dev Proxy

**What:** Add `server.proxy` to `vite.config.ts` to forward `/api` requests to the backend during development. This avoids CORS issues without requiring the backend to allow `localhost:8080`.

**When to use:** Development only (`npm run dev`). Production builds do not use this proxy.

**Example:**

```typescript
// vite.config.ts -- add proxy to existing server config
server: {
  host: "::",
  port: 8080,
  proxy: {
    '/api': {
      target: process.env.VITE_API_BASE_URL || 'https://api.acetrakx.com',
      changeOrigin: true,
      secure: true,
    },
  },
},
```

Source: [Vite server options docs](https://vite.dev/config/server-options)

### Anti-Patterns to Avoid

- **Calling API from components:** Components (`VideoPlayer`, `ModuleQuiz`, `ModuleForm`, `ModuleCard`) must never import `apiClient`. All API calls go through hooks. Components receive data as props.
- **Storing access token in localStorage:** Readable by any JavaScript on the page. XSS attack exfiltrates the token. Store access token in memory only. Store ONLY the refresh token in localStorage.
- **Using apiClient for the refresh call:** The refresh endpoint call must use bare `axios.post()`, not the intercepted `apiClient`. If the refresh itself returns 401 (expired refresh token), the interceptor would try to refresh again, creating an infinite loop.
- **Setting Content-Type header manually on multipart requests:** When the request body is `FormData`, the browser/axios sets `Content-Type: multipart/form-data; boundary=----FormBoundaryXXX` automatically. Manually setting the header omits the boundary, and the server cannot parse the body. Never set Content-Type for multipart.
- **Constructing query keys inline:** Always use the `queryKeys` factory. Inline strings like `['modules', id]` bypass the hierarchy and break prefix-matching invalidation.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP interceptors for JWT | Fetch wrapper with manual before/after hooks | axios interceptors | Axios interceptors are first-class, well-tested, and the community standard for this pattern. Hand-rolling with fetch requires 80-120 lines and is error-prone at the edges (concurrent refresh, retry queuing). |
| Token refresh race condition handling | Custom event emitter or mutex | `isRefreshing` flag + `failedQueue` array in axios interceptor | This is a solved pattern. The flag+queue approach is documented in dozens of production codebases. A mutex or event emitter adds unnecessary abstraction. |
| Snake_case to camelCase conversion | Global `humps` or `axios-case-converter` middleware | Per-field explicit transformer functions | Global auto-conversion breaks fields that are already snake_case in UI types (e.g., `field_key` in `FormField`). Explicit mapping is more transparent and less fragile. |
| Query key management | Inline string arrays throughout hooks | Centralized `queryKeys` factory object | Inline keys are unmaintainable and break prefix-matching invalidation. The factory is the single source of truth for all cache operations. |

**Key insight:** This phase creates infrastructure, not features. Every file should be independently verifiable without running the full app. The api-client can be tested by making a single authenticated request. The transformers can be tested with a JSON fixture. The query keys can be verified by type checking.

## Common Pitfalls

### Pitfall 1: Concurrent 401s Trigger Multiple Refresh Calls

**What goes wrong:** Dashboard mounts and fires 4 requests (profile, modules, certificates, ranking). Access token has expired. All 4 get 401. Without a queue, 4 refresh calls fire simultaneously. ACETrakx rotates refresh tokens, so only the first succeeds. Remaining 3 fail, user is force-logged out.
**Why it happens:** The naive "if 401, refresh and retry" works with single requests. Developers test with one request and move on.
**How to avoid:** Implement the `isRefreshing` + `failedQueue` pattern in the response interceptor (Pattern 3 above). Test by artificially expiring the token and loading the dashboard.
**Warning signs:** User gets logged out randomly; multiple `POST /auth/refresh` in the Network tab at the same millisecond.

### Pitfall 2: Refresh Call Uses apiClient Instead of Bare Axios

**What goes wrong:** `refreshAccessToken()` calls `apiClient.post('/auth/refresh', ...)`. If the refresh token itself has expired, the server returns 401. The response interceptor catches this 401 and tries to refresh again, which calls `apiClient.post('/auth/refresh', ...)` again -- infinite loop until the call stack overflows or the browser kills the tab.
**Why it happens:** Developers instinctively use the shared `apiClient` instance for all API calls.
**How to avoid:** The `refreshAccessToken()` function in `auth.ts` must use `axios.post()` (bare axios import), NOT the `apiClient` instance.
**Warning signs:** Browser tab freezes or shows "Maximum call stack exceeded" after token expiry.

### Pitfall 3: Type Shape Mismatches Between Mock Types and API Types

**What goes wrong:** Existing `training.ts` types use string IDs, camelCase keys, flat arrays. The API returns integer IDs, snake_case keys, paginated envelopes. TypeScript compiles fine (types match mocks), but at runtime: `module.id === "5"` fails when the API sends `5` (number), `modules.map(...)` throws when `modules` is `{ data: [...], meta: {...} }`, and form submissions return 422 because field names are wrong.
**Why it happens:** The types were written to match mock data, not the API. TypeScript provides no runtime protection.
**How to avoid:** Create `src/types/api.ts` with exact API shapes. Write transformer functions that explicitly convert each field. Use the transformers in every hook. Never pass raw API data to components.
**Warning signs:** Blank pages with no errors (components received `undefined`), 422 responses on form submissions, URL params not matching API IDs.

### Pitfall 4: React Query Retries 401 Before Interceptor Handles It

**What goes wrong:** React Query's default retry behavior (3 retries) fires before the Axios interceptor has a chance to refresh the token. The user sees 3 failed retries, then the interceptor runs -- but by then React Query has already marked the query as errored.
**Why it happens:** React Query and Axios both have retry/recovery mechanisms. They can conflict.
**How to avoid:** Configure `QueryClient` to not retry 401/403 responses: `retry: (count, error) => { if (error?.response?.status === 401 || error?.response?.status === 403) return false; return count < 2; }`. Let the Axios interceptor handle auth errors.
**Warning signs:** 3x401 responses in Network tab before a single refresh attempt.

### Pitfall 5: Environment Variable Missing VITE_ Prefix

**What goes wrong:** `.env.local` sets `API_BASE_URL=https://...` without the `VITE_` prefix. Vite does not expose it to client-side code. `import.meta.env.API_BASE_URL` is `undefined`. The Axios baseURL becomes `undefined`, and all requests go to the current page origin.
**Why it happens:** Convention differs between Next.js (`NEXT_PUBLIC_`), Create React App (`REACT_APP_`), and Vite (`VITE_`).
**How to avoid:** Always use `VITE_API_BASE_URL` in `.env.local`. Validate at app startup: `if (!import.meta.env.VITE_API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL')`.
**Warning signs:** API requests going to `localhost:8080/api/...` instead of the backend URL.

## Code Examples

### Complete api-client.ts

```typescript
// src/lib/api-client.ts
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, refreshAccessToken, clearTokens } from './auth';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30_000,
});

// --- Request interceptor: attach JWT bearer token ---
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response interceptor: 401 refresh with concurrent request queue ---
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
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
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearTokens();
        window.location.href = '/';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

### Complete auth.ts

```typescript
// src/lib/auth.ts
import axios from 'axios';

const REFRESH_KEY = 'aces_refresh_token';
let _accessToken: string | null = null;

export function getAccessToken(): string | null {
  return _accessToken;
}

export function setTokens(access: string, refresh: string): void {
  _accessToken = access;
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function clearTokens(): void {
  _accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
}

export async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token available');

  // Use bare axios -- NOT apiClient -- to avoid interceptor loop
  const { data } = await axios.post(
    `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
    { refresh_token: refreshToken }
  );

  setTokens(data.access_token, data.refresh_token);
  return data.access_token;
}
```

### API Types (api.ts excerpt)

```typescript
// src/types/api.ts

/** Laravel-style paginated response envelope */
export interface ApiPaginatedResponse<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    per_page: number;
    to: number | null;
    total: number;
  };
}

/** Raw module list item from GET /training/modules */
export interface ApiModuleListItem {
  id: number;
  title: string;
  description: string | null;
  estimated_duration: string | null;
  assignment_status: 'pending' | 'in_progress' | 'complete' | 'overdue';
  completion_percentage: number;
  due_date: string | null;
  category_name: string | null;
  thumbnail_url: string | null;
  content_type: 'video' | 'pdf' | 'form';
  quiz_questions_count: number | null;
}

/** Auth response from POST /auth/otp/verify */
export interface ApiAuthResponse {
  access_token: string;
  refresh_token: string;
  user: ApiUserProfile;
}

/** Raw user profile from GET /users/me */
export interface ApiUserProfile {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  company: string;
  avatar_url: string | null;
  completed_modules: number;
  total_modules: number;
}

/** Raw certificate from GET /training/certificates */
export interface ApiCertificate {
  id: number;
  module_id: number;
  module_name: string;
  completed_at: string;
  expires_at: string | null;
}
```

### QueryClient Configuration

```typescript
// In App.tsx -- replace the current `new QueryClient()` with:
import { QueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,   // 5 minutes
      gcTime: 10 * 60 * 1000,     // 10 minutes
      refetchOnWindowFocus: false, // mobile construction workers -- preserve data
      retry: (failureCount, error: any) => {
        // Don't retry auth errors -- Axios interceptor handles 401 refresh
        if (error?.response?.status === 401 || error?.response?.status === 403) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});
```

### Vite Dev Proxy Configuration

```typescript
// vite.config.ts -- updated server config
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      '/api': {
        target: process.env.VITE_API_BASE_URL || 'https://api.acetrakx.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `keepPreviousData: true` option | `placeholderData: keepPreviousData` (imported function) | TanStack Query v5 | Must import `keepPreviousData` from `@tanstack/react-query` and pass as `placeholderData` value |
| `cacheTime` option | `gcTime` option | TanStack Query v5 | Renamed for clarity; same behavior |
| `onSuccess`/`onError` callbacks on `useQuery` | `onSuccess`/`onError` on `useMutation` only; use `useEffect` or component logic for queries | TanStack Query v5 | Query-level callbacks were removed in v5; mutation callbacks remain |
| `@types/axios` separate package | Types bundled with `axios` since v1.0 | axios v1.0 (2022) | Do NOT install `@types/axios` -- it may be stale third-party types |

**Deprecated/outdated:**
- `axios-jwt`: Opinionated wrapper that stores both tokens in localStorage. Fights the in-memory access token pattern.
- `axios-auth-refresh`: Helper for the refresh interceptor. Adds a dependency for ~30 lines of code. The `isRefreshing + failedQueue` pattern is simple enough to implement directly.
- `react-query-auth`: Auth + React Query wrapper. Adds abstraction for a problem solvable with a plain `AuthContext` + axios instance.

## Open Questions

1. **Exact API response field names for modules**
   - What we know: The project research documents the API uses snake_case and integer IDs. The `API_REQUIREMENTS.md` in the repo shows camelCase field names (written from frontend perspective).
   - What's unclear: The exact field names in the ACETrakx OpenAPI spec (e.g., `assignment_status` vs `status`, `completion_percentage` vs `progress`, `estimated_duration` vs `duration`).
   - Recommendation: Define `api.ts` types based on best understanding from project research docs. The transformer layer provides a single change point if field names differ when testing against the live API. Mark API types with a comment `// Verify against OpenAPI spec` on uncertain fields.

2. **Refresh token endpoint path**
   - What we know: The API uses token rotation on refresh. Auth endpoints are at `/auth/...`.
   - What's unclear: Whether the refresh endpoint is `POST /auth/refresh` or `POST /auth/token/refresh` or another path.
   - Recommendation: Use `POST /auth/refresh` as the assumed path. The `refreshAccessToken()` function in `auth.ts` is a single line to update if the path differs.

3. **Vite proxy vs direct baseURL for dev**
   - What we know: The Vite proxy avoids CORS in development. The `VITE_API_BASE_URL` env var configures the Axios baseURL.
   - What's unclear: Whether the dev workflow should use the proxy (relative `/api` paths) or direct baseURL (full URL, backend must allow localhost CORS).
   - Recommendation: Configure the proxy as an option but default to direct baseURL via `VITE_API_BASE_URL`. The proxy is a fallback for when the backend does not have CORS configured for localhost. Both approaches should work simultaneously -- the proxy forwards `/api` paths, while `apiClient` uses the full baseURL from the env var.

## Sources

### Primary (HIGH confidence)
- [axios npm page](https://www.npmjs.com/package/axios) -- v1.13.5 latest stable, TypeScript bundled, interceptor API verified
- [axios GitHub -- interceptors documentation](https://github.com/axios/axios#interceptors) -- request/response interceptor signatures
- [TanStack Query v5 -- Query Keys](https://tanstack.com/query/v5/docs/react/guides/query-keys) -- array-based keys, prefix matching
- [TanStack Query v5 -- Query Invalidation](https://tanstack.com/query/v5/docs/react/guides/query-invalidation) -- prefix-matching invalidateQueries, exact option
- [TanStack Query v5 -- Paginated Queries](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries) -- `placeholderData: keepPreviousData` pattern
- [Vite server options docs](https://vite.dev/config/server-options) -- `server.proxy` configuration, `changeOrigin`, development-only behavior
- [JWT Storage Security -- Descope](https://www.descope.com/blog/post/developer-guide-jwt-storage) -- access token in memory, refresh token in localStorage
- [OWASP-aligned JWT storage -- WorkOS](https://workos.com/blog/secure-jwt-storage) -- localStorage risk for access tokens
- Existing codebase: `src/types/training.ts`, `src/data/mockData.ts`, `vite.config.ts`, `package.json`, `App.tsx` -- direct inspection

### Secondary (MEDIUM confidence)
- [React Query + Axios Interceptors JWT Auth 2025 -- CodeVoweb](https://codevoweb.com/react-query-context-api-axios-interceptors-jwt-auth/) -- combined pattern
- [Efficient Refresh Token with React Query and Axios -- DEV](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d) -- concurrent refresh queue
- [Refreshing auth token in TanStack Query -- Akhila Ariyachandra](https://akhilaariyachandra.com/blog/refreshing-an-authentication-in-token-in-tanstack-query) -- queue pattern
- [Bulletproofing React App JWT Refresh -- Medium](https://medium.com/@darius-marlowe/bulletproofing-your-react-app-handling-jwt-refresh-tokens-across-parallel-mutations-without-race-4c0fce9d6cbd) -- race condition post-mortem
- Project research docs: `.planning/research/STACK.md`, `.planning/research/ARCHITECTURE.md`, `.planning/research/PITFALLS.md`, `.planning/research/FEATURES.md` -- verified patterns from milestone research

### Tertiary (LOW confidence)
- Exact API field names (`assignment_status`, `completion_percentage`, etc.) -- inferred from project research naming conventions; needs verification against live OpenAPI spec

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- single new dependency (axios v1.13.5), verified on npm; all other libraries already present and validated
- Architecture: HIGH -- patterns align with project research documents (`ARCHITECTURE.md`, `STACK.md`) which were produced from codebase analysis and official docs
- Pitfalls: HIGH -- concurrent 401 race condition and type mismatches are well-documented patterns; verified against multiple sources and codebase inspection
- Query keys: HIGH -- TanStack Query v5 prefix matching verified against official docs
- Vite proxy: HIGH -- verified against Vite server options documentation

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable domain -- axios, TanStack Query, and Vite are mature libraries with predictable release cadences)
