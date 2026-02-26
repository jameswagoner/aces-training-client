# Stack Research

**Domain:** REST API Integration — Laravel JWT auth, paginated responses, signed URLs, multipart uploads
**Researched:** 2026-02-25
**Confidence:** HIGH

## Context: What Already Exists

This is a SUBSEQUENT MILESTONE research file. The following are already installed and validated — do NOT re-add or change them:

| Already Present | Version | Notes |
|-----------------|---------|-------|
| @tanstack/react-query | ^5.83.0 | Installed but minimally used — ready to activate |
| react-hook-form | ^7.61.1 | Active, used for forms |
| zod | ^3.25.76 | Active, schema validation |
| input-otp | ^1.4.2 | Already installed for OTP UI |
| hls.js | ^1.6.15 | Active, HLS video playback |
| react-router-dom | ^7.13.0 | Active, routing |
| sonner | ^1.7.4 | Active, toast notifications |

The research below covers ONLY what must be added or changed for v2.0 API integration.

---

## Recommended Stack — New Additions Only

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| axios | ^1.13.5 | HTTP client with request/response interceptors | JWT auth requires intercepting every request to attach `Authorization: Bearer <token>` headers, and intercepting every 401 response to attempt a token refresh before retrying. Axios has first-class interceptor support built in. The native `fetch` API requires a hand-rolled wrapper to achieve equivalent behavior — doable but error-prone at the edges (concurrent refresh races, retry queuing). Axios is the proven standard for this pattern. Ships its own TypeScript types. 11.7KB gzipped — acceptable for an app already shipping hls.js. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None required | — | Multipart file upload | Use native `FormData` + `axios.post()`. No library needed. The browser builds the correct `multipart/form-data` boundary automatically when you pass a `FormData` object as the request body. Adding a library here would be over-engineering. |
| None required | — | OTP input UI | `input-otp@^1.4.2` is already installed. It handles the 6-digit SMS OTP input pattern needed for the new auth flow. |
| None required | — | Pagination | TanStack Query v5's `useQuery` with a page param in the query key is sufficient for Laravel-style `{ data, links, meta }` pagination. No additional library. |
| None required | — | Token storage | Access token → React context (in-memory). Refresh token → `localStorage` (pragmatic for mobile PWA where cookies are unreliable). No library needed; direct `localStorage` access is fine. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vite server.proxy | Dev-only CORS bypass for local API calls | Add `server.proxy` to `vite.config.ts` to forward `/api` to the Laravel backend during development. No additional package. Proxy is Vite-native. |

---

## Installation

```bash
# Only new dependency
npm install axios@^1.13.5
```

No additional dev dependencies needed. All types are bundled with axios since v1.0.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| axios | Native `fetch` | Only when you don't need interceptors OR you want to hand-roll an interceptor wrapper. For this project, interceptors are non-negotiable (JWT attach + refresh + retry on 401). Fetch would require 50-100 lines of boilerplate to replicate what axios interceptors give you for free. |
| axios | `ky` (fetch wrapper) | `ky` is a lightweight fetch wrapper (~3KB) with hook-based interceptors. Valid alternative if bundle size is a priority. However, the community pattern for React+TanStack Query+JWT refresh is overwhelmingly documented with axios. Less googling for edge cases (concurrent refresh race conditions, retry queuing). |
| axios | `wretch` | Similar to ky. Chainable API, good TypeScript support. Same trade-off: less community documentation for React JWT patterns than axios. |
| React context (in-memory) for access token | `localStorage` for access token | localStorage is vulnerable to XSS. In-memory access token is cleared on page reload — acceptable because the refresh token in localStorage can silently re-issue a new access token on app start. The ACETrakx backend uses rotation on refresh, so the refresh token is short-lived by nature. |
| `localStorage` for refresh token | HttpOnly cookie for refresh token | HttpOnly cookies are the gold standard but require CORS `credentials: 'include'` coordination with the Laravel backend. For a mobile PWA, cookies are less reliable across origins and PWA install scopes. localStorage is the pragmatic choice here given mobile-first deployment. Acceptable risk given the app's audience (crew member internal tool, not a public financial app). |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `axios-jwt` npm package | Adds an opinionated wrapper over axios token storage that presumes localStorage for both tokens. We need access token in memory, refresh in localStorage — this package fights that split. | Hand-rolled axios interceptor (50 lines max, full control) |
| `axios-auth-refresh` npm package | Another interceptor helper that is fine but adds a dependency for 30 lines of code. The refresh race condition it solves is straightforward to implement with a `let isRefreshing = false` flag. | Implement token refresh interceptor directly in the api client module |
| `react-query-auth` library | Opinionated auth + React Query wrapper. Adds abstraction for a problem this project can solve with a plain `AuthContext` + axios instance. | `AuthContext` + custom hooks wrapping TanStack Query |
| base64 image encoding in form submissions | Inflates payload size by ~33%, puts large binary data in JSON, runs into server body size limits. The ACETrakx backend explicitly requires multipart. | Native `FormData` with `axios.post()` — browser handles encoding |
| Setting `Content-Type: multipart/form-data` manually | When you set this header manually, the `boundary` parameter is missing and the server cannot parse the body. This is one of the most common multipart upload bugs. | Never set `Content-Type` for multipart — let axios/browser set it automatically when body is `FormData` |
| `@types/axios` | Does not exist as a separate package. Axios ships its own TypeScript definitions since v1.0. Any `@types/axios` package found is third-party and potentially stale. | Just `npm install axios` — types are included |

---

## Integration Patterns

### Pattern 1: Axios Instance with JWT Interceptors

Create a single axios instance. All API calls in the app go through this instance. Never use raw `axios.get()` / `fetch()` in components.

```typescript
// src/lib/api-client.ts
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
});

// Attach token to every request
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken(); // from AuthContext or in-memory store
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh token on 401, retry original request
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return apiClient(original);
        });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const newToken = await refreshAccessToken(); // calls /auth/refresh
        setAccessToken(newToken); // update in-memory store
        failedQueue.forEach(({ resolve }) => resolve(newToken));
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      } catch (refreshError) {
        failedQueue.forEach(({ reject }) => reject(refreshError));
        logout(); // clear tokens, redirect to login
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
        failedQueue = [];
      }
    }
    return Promise.reject(error);
  }
);
```

**Why the queue matters:** Without `failedQueue`, if three requests fire simultaneously and all get 401, three concurrent refresh calls race. The queue ensures only one refresh fires and all pending requests use the resulting new token.

### Pattern 2: TanStack Query with Laravel Pagination

Laravel returns `{ data: [], links: { first, last, prev, next }, meta: { current_page, last_page, total } }`. Use `keepPreviousData` for smooth page transitions.

```typescript
// Standard paginated list query
const { data, isLoading, isPlaceholderData } = useQuery({
  queryKey: ['modules', { page, status }],
  queryFn: () => apiClient.get('/training/modules', { params: { page, status } }).then(r => r.data),
  placeholderData: keepPreviousData, // v5 API — replaces keepPreviousData option
  staleTime: 60_000, // modules list doesn't need to be real-time
});

// Navigate pages using meta
const hasMore = data?.meta?.current_page < data?.meta?.last_page;
```

### Pattern 3: Signed URL Fetch for Video/PDF

Signed URLs from the ACETrakx API have a TTL. Fetch fresh URL before handing to HLS player. Cache with short staleTime matching the URL TTL.

```typescript
// Fetch signed URL, not the media itself
const { data: signedUrl } = useQuery({
  queryKey: ['signed-url', moduleId, 'video'],
  queryFn: () =>
    apiClient.get(`/training/modules/${moduleId}/content-url`).then(r => r.data.url),
  staleTime: 5 * 60 * 1000,   // 5 min — shorter than typical URL TTL
  gcTime: 6 * 60 * 1000,       // keep in cache slightly longer
  refetchOnWindowFocus: false,  // don't refresh mid-playback
});
// Pass signedUrl to <VideoPlayer src={signedUrl} />
```

### Pattern 4: Multipart File Upload (No Extra Library)

```typescript
// Incident report or form image upload — multipart, NOT base64
async function uploadFormWithImages(moduleId: number, formData: FormValues, images: File[]) {
  const body = new FormData();
  // Append JSON fields individually (Laravel reads from form body, not JSON)
  Object.entries(formData).forEach(([key, value]) => {
    body.append(key, String(value));
  });
  // Append each image file
  images.forEach((file) => {
    body.append('photos[]', file); // match Laravel's expected key
  });
  // DO NOT set Content-Type header — axios/browser adds multipart boundary automatically
  return apiClient.post(`/training/modules/${moduleId}/form-submissions`, body);
}
```

### Pattern 5: Vite Dev Proxy for CORS

```typescript
// vite.config.ts — add proxy to existing config
server: {
  host: "::",
  port: 8080,
  proxy: {
    '/api': {
      target: process.env.VITE_API_BASE_URL || 'https://api.acetrakx.com',
      changeOrigin: true,
      secure: true,
    }
  }
}
```

This only runs during `npm run dev`. Production does not use this proxy — CORS headers must be configured on the Laravel backend for the production domain.

---

## Token Storage Decision

| Token | Storage | Rationale |
|-------|---------|-----------|
| Access token (short-lived, ~15 min) | React context / module-level variable | Never touches DOM storage. Cleared on page reload — acceptable because refresh token can silently re-issue. Immune to XSS token theft. |
| Refresh token (longer-lived, rotation on use) | `localStorage` | PWA requirement: app must survive page reload and tab close/reopen. Cookie-based refresh requires backend `SameSite` and `withCredentials` coordination that is fragile across PWA install scopes. localStorage accepted risk given internal crew member audience. Scope the key to avoid conflicts: `acetrakx_refresh_token`. |

---

## Environment Variables

```bash
# .env.local (not committed)
VITE_API_BASE_URL=https://api.acetrakx.com/api
```

Access in code via `import.meta.env.VITE_API_BASE_URL`. The `VITE_` prefix is required for Vite to expose the variable to client-side code.

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| axios@^1.13.5 | React 18.x | No React dependency in axios. Integrates via plain async functions. |
| axios@^1.13.5 | TanStack Query v5 | axios is the `queryFn` transport. TanStack Query wraps it transparently. Works via promise-based API. |
| axios@^1.13.5 | TypeScript 5.x | axios ships built-in `.d.ts` definitions since v1.0. No `@types/axios` needed. |
| axios@^1.13.5 | Vite 5.x | Standard ESM package. Import via `import axios from 'axios'`. No Vite plugin needed. |
| input-otp@^1.4.2 (existing) | shadcn/ui | Compatible. shadcn/ui OTP component is built on top of `input-otp`. Already installed. |

---

## Sources

- [axios npm page](https://www.npmjs.com/package/axios) — v1.13.5 is latest stable (February 2026), TypeScript bundled (HIGH confidence)
- [Axios vs. Fetch (2025 update) — LogRocket](https://blog.logrocket.com/axios-vs-fetch-2025/) — interceptors are the decisive advantage for JWT auth patterns (HIGH confidence)
- [React Query + Axios Interceptors JWT 2025 — CodevoWeb](https://codevoweb.com/react-query-context-api-axios-interceptors-jwt-auth/) — demonstrates the combined TanStack Query + axios interceptor pattern (MEDIUM confidence)
- [TanStack Query v5 Paginated Queries docs](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries) — `keepPreviousData`, query key with page param (HIGH confidence)
- [TanStack Query v5 Infinite Queries docs](https://tanstack.com/query/v5/docs/framework/react/examples/load-more-infinite-scroll) — `useInfiniteQuery` for load-more patterns (HIGH confidence)
- [MDN: Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) — don't set Content-Type for multipart (HIGH confidence)
- [How to Multipart File Upload with React Hook Form — Refine](https://refine.dev/blog/how-to-multipart-file-upload-with-react-hook-form/) — FormData + axios pattern, no library needed (MEDIUM confidence)
- [JWT Storage: developer guide — Descope](https://www.descope.com/blog/post/developer-guide-jwt-storage) — access token in memory, refresh in HttpOnly cookie recommended; localStorage as pragmatic alternative (MEDIUM confidence)
- [Refresh Token with React Query — Akhila Ariyachandra](https://akhilaariyachandra.com/blog/refreshing-an-authentication-in-token-in-tanstack-query) — queue pattern for concurrent refresh race condition (MEDIUM confidence)
- [TanStack Query discussion: token interceptor](https://github.com/TanStack/query/discussions/931) — official guidance: handle auth at HTTP client layer (axios), not inside React Query (HIGH confidence)
- [Vite server options docs](https://vite.dev/config/server-options) — `server.proxy` configuration for dev CORS bypass (HIGH confidence)
- [Signed URL playback — Mux best practices 2025](https://www.mux.com/articles/best-practices-for-video-playback-a-complete-guide-2025) — fetch fresh signed URL on-demand, short staleTime cache (MEDIUM confidence)

---
*Stack research for: Laravel REST API integration (JWT auth, paginated responses, signed URLs, multipart uploads)*
*Researched: 2026-02-25*
