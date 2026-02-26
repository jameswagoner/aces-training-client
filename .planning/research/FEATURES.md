# Feature Research

**Domain:** React SPA API integration — replacing mock data with a real REST backend (ACETrakx Mobile API)
**Researched:** 2026-02-25
**Confidence:** HIGH

## Feature Landscape

This milestone is an integration milestone, not a product feature milestone. The user-visible features are
already built. The work is wiring each page and component to live data and replacing all simulated
behaviors with real API calls. Features are categorized by their integration pattern, not by novelty.

---

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels broken or incomplete on real data.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| SMS OTP authentication | App currently auto-redirects to dashboard after a fake delay. A real login gate is non-negotiable before shipping | MEDIUM | Replace magic-link UI in LoginPage with 6-digit OTP code entry. POST /auth/otp/send then POST /auth/otp/verify. JWT stored in memory + refresh token in localStorage. No HTTPOnly cookie option confirmed for this API. |
| JWT bearer token on every request | API returns 401 on all protected endpoints without it. Every authenticated page call fails silently in the current mock state | LOW | Axios request interceptor attaches `Authorization: Bearer {token}` from auth state. Single implementation point covers all API calls. |
| JWT refresh on 401 (token rotation) | Access tokens expire. Without silent refresh, users get logged out mid-session | HIGH | Axios response interceptor catches 401, calls POST /auth/refresh, retries original request. Must handle concurrent 401s with a queue to avoid multiple refresh calls. The API uses rotation — old refresh token is invalidated on use. |
| Auth-guarded routes | All pages except Login are currently unprotected. On real auth, hitting /dashboard while logged out must redirect to / | LOW | React Router v7 route guard component wrapping protected routes. Reads auth state from React Context. |
| Training module list from API | DashboardPage and TrainingPage currently use hardcoded mockModules array | LOW | Replace mockModules import with useQuery(['training/modules'], ...). GET /training/modules returns paginated response { data, links, meta }. Initial page renders first page. |
| Module list pagination | API returns Laravel-style pagination. UI must load more as user scrolls or pages | MEDIUM | Load-more button or infinite scroll. meta.current_page / meta.last_page drives disabled state. Accumulate pages in React Query with keepPreviousData or useInfiniteQuery. |
| Module detail from API | ModuleDetailPage currently looks up a module by ID from the mock array | LOW | Replace mock lookup with useQuery(['training/modules', id], ...) calling GET /training/modules/{id}. The API returns the full module with steps. |
| Signed URL fetch for video | Video URLs are time-limited signed URLs — not static URLs. Current mock uses a public MP4. The player will 403 if given a stale signed URL | HIGH | Before passing src to the HLS player, call POST /training/modules/{id}/video-url to get a fresh signed URL. Cache the result in React Query with a short staleTime (< URL TTL). Never pass the stored module URL directly to the player. |
| Signed URL fetch for PDF | Same issue — PDF URLs are signed and time-limited | MEDIUM | POST /training/modules/{id}/pdf-url before opening/displaying PDF viewer. Same pattern as video URL. |
| User profile from API | DashboardPage and ProfilePage display mockUser data (hardcoded name, role, company, stats) | LOW | Replace mockUser with useQuery(['users/me'], ...) calling GET /users/me. Map API response shape to existing UserProfile type. API uses integer IDs — type may need updating from string to number. |
| Team ranking from API | DashboardPage has a team ranking card wired to mock data | LOW | useQuery(['user/team-ranking'], ...) calling GET /user/team-ranking. Already isolated in the dashboard UI. |
| Certificate list from API | ProfilePage and DashboardPage show mock certificates | LOW | useQuery(['training/certificates'], ...) calling GET /training/certificates (paginated). |
| Server-side quiz submission | ModuleQuiz currently scores answers client-side. The correct answers are embedded in the questions array returned by the API — server must validate | MEDIUM | POST /training/modules/{id}/quiz-submit with { answers: { [questionId]: selectedIndex } }. Server returns { score, total, passed }. On pass: mark module complete. On fail: show retry. Remove client-side correct answer comparison. |
| Form submission via API | ModuleForm currently calls a simulated onComplete callback | MEDIUM | POST /training/modules/{id}/form-submit with responses object. Existing form data structure uses `formData` key — API expects `responses` key (mapping change required). |
| Form image upload (multipart) | IncidentReportForm and ModuleForm encode photos as base64 strings in form state. API accepts multipart uploads, max 10MB per file, max 5 files | HIGH | POST /training/modules/{id}/form-images with FormData (multipart/form-data). Do NOT set Content-Type header manually — browser sets boundary automatically. Upload images separately, receive server-side keys, include keys in form-submit body. |
| Module start/complete lifecycle | POST /training/modules/{id}/start must be called when a user opens a pending module. POST /training/modules/{id}/complete when they finish | LOW | Call start on ModuleDetailPage mount if module status is pending. Call complete after quiz pass, form submit success, or video 100% playback. |
| Progress reporting for video | VideoPlayer already emits onProgress(percent). This must be sent to the server during playback | MEDIUM | Debounce onProgress callbacks (fire API call no more than once every 5s). POST /training/modules/{id}/progress with { progress: number }. Use React Query mutation, fire-and-forget — do not block UI. |
| Incident reporting via API | IncidentReportForm currently simulates submission with setTimeout. API endpoint is POST /training/incidents with multipart | HIGH | Multipart form with title, occurred_at (ISO datetime), description, incident_type, severity, lat/lng, and photos[] files. Current form model has `date` + `time` as separate fields — must combine into ISO datetime for API. Field name mapping required. |
| Safety data from API | SafetyPage shows mock references, documents, and emergency contacts | LOW | Three separate useQuery calls: GET /safety/references, GET /safety/documents, GET /safety/emergency-contacts. Each replaces a hardcoded mock array. |
| Logout via API | Current logout navigates to / and clears nothing persistent | LOW | POST /auth/logout, then clear auth tokens from state and localStorage. React Query cache should be reset (queryClient.clear()). |
| Loading states on all data-fetching screens | Users on mobile networks will see loading gaps. No loading states exist in current mock-only app | MEDIUM | Each useQuery exposes isLoading. Every page with data needs a skeleton or spinner state. Existing shadcn Skeleton component is available. |
| Error states on all data-fetching screens | API calls will fail. Current app has no error handling for failed data loads | MEDIUM | Each useQuery exposes isError. Pages need an error fallback UI. React Query's retry behavior (3 retries by default) handles transient failures. |

---

### Differentiators (Competitive Advantage)

Features that add meaningful value beyond basic wiring. Not required for v2.0 launch but worth building if the cost is low during integration work.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Optimistic UI for module start | Instantly show a module as "in_progress" when the user taps it, without waiting for the API round-trip. Feels fast on poor mobile connections | LOW | useMutation with onMutate for optimistic update, onError to rollback. React Query handles this cleanly. Only applies to status badge — not worth doing for all mutations. |
| Stale-while-revalidate for module list | Module list rerenders from cache immediately on return to TrainingPage, then silently refetches. No loading spinner on revisit | LOW | React Query's default behavior. Set staleTime to 60 seconds for module list. Free once useQuery is wired. |
| Token expiry pre-check | Decode the JWT exp claim client-side before each request. If within 60 seconds of expiry, proactively refresh. Prevents the 401 → refresh → retry round-trip | MEDIUM | Parse JWT payload (base64 decode, no library needed). Compare exp to Date.now(). Trigger refresh in the Axios request interceptor before the call goes out. |
| React Query DevTools (dev only) | Visibility into cache state, query status, and mutation history while developing. Dramatically speeds up API integration debugging | LOW | Install @tanstack/react-query-devtools. Render inside QueryClientProvider only when import.meta.env.DEV. Zero production impact. |
| Form definition from API | FormDefinition is currently embedded in module mock data. The API has a dedicated endpoint POST /training/modules/{id}/form-definition. Fetching it separately allows the form schema to be updated server-side without a new app release | MEDIUM | useQuery for form definition, triggered when module contentType is 'form'. Decouples form schema from module data. |
| Certificate status badge | API returns expiresAt on certificates. Displaying "Valid", "Expiring Soon" (< 30 days), or "Expired" on the ProfilePage gives users actionable information | LOW | Pure frontend computation from certificate.expiresAt. Compare to current date. Styling with shadcn Badge variants. |

---

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Token storage in localStorage (access token) | "Simple, persistent across tabs and reloads" | localStorage is readable by any JavaScript on the page. XSS attack exfiltrates the access token. Short-lived access tokens in memory + refresh token in localStorage is the correct split for this API's auth model | Store access token in React state (in-memory). Store refresh token in localStorage. On page reload, use the refresh token to get a new access token silently. |
| Global loading spinner during API calls | "Show the user something is happening" | A full-screen overlay that blocks interaction is annoying on fast connections and confusing on slow ones. It also doesn't tell the user what is loading | Per-section skeleton loaders (shadcn Skeleton). Loading state is scoped to the component waiting for data, not the entire screen. |
| Polling for module status updates | "Keep module list fresh so overdue transitions show immediately" | Polling adds load to the server and wastes bandwidth on mobile. Overdue status is a server-side computed field — it does not change in real-time within a user session | Refetch on window focus (React Query default). If overdue detection is critical, a short 5-minute staleTime with background refetch is sufficient. |
| Caching video content in Service Worker | "Workers on bad connections need offline access to training videos" | HLS segments are many files. Caching a full HLS stream requires careful cache management. This is a v3.0 problem with its own architecture (single-quality MP4 fallback, quota management). Doing it in v2.0 introduces complexity that could break the integration milestone | Defer to v3.0. The PWA Service Worker is already configured. The hook is in place. |
| Custom HTTP client (hand-rolled fetch wrapper) | "Avoid adding Axios as a dependency" | Implementing retry logic, interceptors, request queuing, and error normalization correctly with raw fetch is hundreds of lines. Axios is 14KB gzipped and already the community standard for this exact use case | Use Axios with interceptors for auth. It is the most proven solution for the JWT interceptor + refresh queue pattern needed here. |
| Base64 image encoding in form submissions | "Simpler than multipart" | Base64 increases payload size by ~33%. A 5MB photo becomes ~6.7MB in base64. The API explicitly uses multipart. Base64 is a mock-era shortcut that must be replaced | FormData with .append('photos[]', file) for multipart upload. Browser handles encoding. |
| Profile editing (PATCH /users/me) | "Users should be able to update their profile" | Explicitly out of scope for v2.0 per PROJECT.md. The API supports it but no UI is designed. Adding it now adds scope without validation | Read-only profile for v2.0. Add in v3.0 with design input. |
| Notification system | "The API has GET /notifications" | Out of scope for v2.0 per PROJECT.md. The API supports it but the UX is undefined. The bell icon in the header is already there but inactive | Leave the bell icon present but inactive. Wire in v3.0 with a defined UX. |
| Real-time data with WebSockets | "Module assignments could update in real-time" | The API uses standard request/response. WebSockets add server-side infrastructure requirements. Standard fetch with React Query's stale-while-revalidate provides sufficient freshness for a training platform | React Query refetch-on-focus is the right solution for this domain. |

---

## Feature Dependencies

```
[JWT auth (OTP flow)]
    |-- required by --> [Every protected API call]
    |-- required by --> [Route guards]
    |-- enables ------> [Module list from API]
    |-- enables ------> [User profile from API]
    |-- enables ------> [Certificate list from API]
    |-- enables ------> [Safety data from API]

[Axios client with interceptors]
    |-- required by --> [JWT bearer token on requests]
    |-- required by --> [JWT refresh on 401]
    |-- enables ------> [All React Query fetchers]

[JWT refresh interceptor]
    |-- requires -----> [Axios client]
    |-- requires -----> [Refresh token in localStorage]
    |-- blocks -------> [Concurrent 401 queue] (must handle before shipping)

[Module detail from API]
    |-- required by --> [Signed URL fetch for video]
    |-- required by --> [Signed URL fetch for PDF]
    |-- required by --> [Form definition from API]
    |-- required by --> [Module start lifecycle]

[Signed URL fetch for video]
    |-- required by --> [HLS player playback] (player can't start without a URL)
    |-- conflicts -----> [Caching video URL in module data] (URL expires; don't cache long)

[Module start lifecycle]
    |-- required by --> [Progress reporting]
    |-- required by --> [Quiz submission]
    |-- required by --> [Form submission]
    |-- required by --> [Module complete]

[Form image upload (multipart)]
    |-- required by --> [Form submission] (image keys sent in form body)
    |-- conflicts -----> [Base64 encoding] (must remove, not coexist)

[Incident reporting via API]
    |-- requires -----> [Multipart form upload pattern]
    |-- requires -----> [date+time → ISO datetime conversion]

[Server-side quiz submission]
    |-- required by --> [Module complete] (complete is called after pass)
    |-- conflicts -----> [Client-side quiz scoring] (remove correctAnswer from question model after server takes over)
```

### Dependency Notes

- **Axios interceptors block all other API work:** The auth interceptor (bearer token) and refresh interceptor (401 handling) must be built first. Every other API call depends on them being in place. This is Phase 1.
- **Signed URL fetch must happen immediately before playback:** The video player cannot receive the stored module URL. A fresh signed URL must be fetched each time the module detail page loads or the video is restarted. This is a strict ordering requirement.
- **Form image upload precedes form submission:** Images must be uploaded separately first, receive server-side file keys, then those keys are included in the form-submit body. Form submission cannot happen in a single multipart call for this API.
- **Module start precedes progress and quiz:** The API requires the module to be in "in_progress" state before accepting progress updates. Call start on mount if status is "pending".
- **Token refresh requires a concurrent request queue:** Without a queue, if 3 API calls 401 simultaneously, 3 refresh calls fire. The second and third will fail because the refresh token was already rotated by the first. This is the most dangerous edge case in the entire milestone.

---

## MVP Definition

### Launch With (v2.0)

Minimum integration — what is needed for the app to function with real data and no mock dependencies.

- [ ] Axios client with base URL from environment variable — foundation for everything
- [ ] Request interceptor attaching JWT bearer token — required for all protected endpoints
- [ ] Response interceptor with refresh + concurrent 401 queue — prevents mid-session logout
- [ ] SMS OTP login flow replacing magic link mock — real authentication gate
- [ ] Auth-guarded routes — redirect to login when unauthenticated
- [ ] GET /users/me replacing mockUser — live profile and stats
- [ ] GET /training/modules with pagination replacing mockModules — live module list
- [ ] GET /training/modules/{id} replacing mock lookup — live module detail
- [ ] POST /training/modules/{id}/video-url before HLS player loads — signed URL delivery
- [ ] POST /training/modules/{id}/pdf-url before PDF display — signed URL delivery
- [ ] POST /training/modules/{id}/start on module open (pending status) — lifecycle
- [ ] POST /training/modules/{id}/progress debounced from video player callbacks — progress tracking
- [ ] POST /training/modules/{id}/quiz-submit replacing client-side scoring — server validation
- [ ] POST /training/modules/{id}/complete after quiz pass or form submit — completion
- [ ] POST /training/modules/{id}/form-definition for form-type modules — live form schema
- [ ] POST /training/modules/{id}/form-images for photo fields — multipart upload
- [ ] POST /training/modules/{id}/form-submit with responses key — form completion
- [ ] GET /training/certificates replacing mock certificates — live certificate list
- [ ] POST /training/incidents with multipart replacing simulated submit — real incident reporting
- [ ] GET /safety/references, /safety/documents, /safety/emergency-contacts — live safety data
- [ ] GET /user/team-ranking replacing mock ranking — live leaderboard
- [ ] POST /auth/logout with token clear and cache reset — real logout
- [ ] Loading states (skeleton) on all data-fetching screens — required for real network latency
- [ ] Error states on all data-fetching screens — required for real API failures
- [ ] Remove src/data/mockData.ts entirely — clean removal of mock layer

### Add After Validation (v2.x)

Features to add once core API integration is confirmed stable in production.

- [ ] Token expiry pre-check in request interceptor — reduces 401 round-trips
- [ ] Certificate expiry status badge ("Expiring Soon", "Expired") — low effort, high user value
- [ ] Optimistic UI for module start — UX polish, not a correctness issue
- [ ] React Query DevTools in development — already justifies itself during integration phase

### Future Consideration (v3+)

Features to defer until v2.0 is validated in the field.

- [ ] Profile editing (PATCH /users/me) — no UI design yet; out of scope
- [ ] Notification system (GET /notifications) — no UX design yet; out of scope
- [ ] Offline content caching — requires Service Worker HLS caching strategy
- [ ] Real-time updates — no confirmed need for WebSockets; React Query is sufficient

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Axios client + JWT interceptors | HIGH | LOW | P1 |
| SMS OTP login | HIGH | MEDIUM | P1 |
| Auth-guarded routes | HIGH | LOW | P1 |
| Module list from API + pagination | HIGH | MEDIUM | P1 |
| Module detail from API | HIGH | LOW | P1 |
| Signed URL fetch for video | HIGH | MEDIUM | P1 |
| JWT refresh with concurrent 401 queue | HIGH | HIGH | P1 |
| Module lifecycle (start/complete) | HIGH | LOW | P1 |
| Server-side quiz submission | HIGH | MEDIUM | P1 |
| Form submission with multipart images | HIGH | HIGH | P1 |
| Incident reporting via API (multipart) | HIGH | HIGH | P1 |
| User profile from API | MEDIUM | LOW | P1 |
| Certificate list from API | MEDIUM | LOW | P1 |
| Safety data from API | MEDIUM | LOW | P1 |
| Video progress reporting | MEDIUM | MEDIUM | P1 |
| Loading states (skeleton screens) | HIGH | MEDIUM | P1 |
| Error states | HIGH | MEDIUM | P1 |
| Remove mockData.ts | HIGH | LOW | P1 |
| Signed URL fetch for PDF | MEDIUM | LOW | P2 |
| Form definition from API | MEDIUM | MEDIUM | P2 |
| Team ranking from API | LOW | LOW | P2 |
| Token expiry pre-check | MEDIUM | MEDIUM | P2 |
| Certificate status badge | LOW | LOW | P2 |
| Optimistic UI for module start | LOW | LOW | P3 |
| Notification system | LOW | HIGH | P3 |
| Profile editing | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for v2.0 launch — the mock layer cannot remain
- P2: Should have, add within v2.0 milestone where effort allows
- P3: Nice to have, future milestone

---

## Integration Pattern Reference

### Auth Flow (OTP)

The existing LoginPage UI shows a "magic link sent" screen. The real API uses a 6-digit SMS OTP code, not a link. The UI needs a second step: an OTP code entry form between the phone input and the dashboard redirect.

```
User enters phone
    → POST /auth/otp/send { phone_number }
    → Show OTP code entry UI
User enters 6-digit code
    → POST /auth/otp/verify { phone_number, otp_code }
    → Receive { access_token, refresh_token, user }
    → Store access_token in React state (memory)
    → Store refresh_token in localStorage
    → Navigate to /dashboard
```

### Axios Client Setup

```typescript
// src/lib/api.ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach access token
api.interceptors.request.use((config) => {
  const token = getAccessToken(); // from auth context
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — refresh on 401
let isRefreshing = false;
let failedQueue: Array<{ resolve: Function; reject: Function }> = [];

api.interceptors.response.use(null, async (error) => {
  if (error.response?.status !== 401) return Promise.reject(error);
  if (isRefreshing) {
    return new Promise((resolve, reject) => failedQueue.push({ resolve, reject }));
  }
  isRefreshing = true;
  try {
    const refreshToken = localStorage.getItem('refresh_token');
    const { data } = await axios.post('/auth/refresh', { refresh_token: refreshToken });
    setAccessToken(data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    processQueue(null, data.access_token);
    return api(error.config); // retry original
  } catch (refreshError) {
    processQueue(refreshError, null);
    clearAuth(); // logout
    return Promise.reject(refreshError);
  } finally {
    isRefreshing = false;
  }
});
```

### Signed URL Delivery Pattern

```typescript
// Fetch signed URL immediately before playback — never use stored module URL
const { data: videoUrlData } = useQuery({
  queryKey: ['video-url', moduleId],
  queryFn: () => api.post(`/training/modules/${moduleId}/video-url`).then(r => r.data),
  staleTime: 4 * 60 * 1000, // 4 minutes (before typical URL TTL)
  gcTime: 5 * 60 * 1000,
  enabled: !!moduleId && module?.contentType === 'video',
});
// Pass videoUrlData.url to the HLS player src prop
```

### Multipart Image Upload Pattern

```typescript
// Upload images first, get keys, then include in form submit
const uploadImages = async (files: File[]): Promise<string[]> => {
  const formData = new FormData();
  files.forEach(file => formData.append('images[]', file));
  // Do NOT set Content-Type — browser sets it with boundary
  const response = await api.post(
    `/training/modules/${moduleId}/form-images`,
    formData,
    { headers: { 'Content-Type': undefined } }
  );
  return response.data.keys; // server returns file keys
};
```

### Field Mapping: Mock vs API

| Concern | Mock Shape | API Shape | Action |
|---------|------------|-----------|--------|
| Form data key | `formData` | `responses` | Rename on submit |
| Module ID type | string `"1"` | integer `1` | Accept both in types |
| Auth flow | magic link → auto-redirect | OTP code → verify → JWT | Replace login flow |
| Video URL | static MP4 in module | signed URL via POST endpoint | Fetch before play |
| Incident date+time | `date: "2026-02-25"`, `time: "14:30"` | `occurred_at: "2026-02-25T14:30:00Z"` | Combine before submit |
| Incident photos | base64 string array | multipart files | Replace encoding approach |
| Module list | flat array | `{ data, links, meta }` paginated | Unwrap data, handle pagination |

---

## Sources

- [TanStack Query Authentication Discussion #3253](https://github.com/TanStack/query/discussions/3253) — MEDIUM confidence, community patterns for auth with React Query
- [React Query + Axios Interceptors JWT Auth 2025 (CodeVoweb)](https://codevoweb.com/react-query-context-api-axios-interceptors-jwt-auth/) — MEDIUM confidence, production refresh token patterns
- [Efficient Refresh Token with React Query and Axios (DEV)](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d) — MEDIUM confidence, concurrent request queue pattern
- [Signed URLs for Secure Video Playback (Mux)](https://www.mux.com/articles/securing-video-playback-with-signed-urls) — HIGH confidence, signed URL delivery best practices
- [MDN: Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) — HIGH confidence, multipart upload fundamentals
- [React Hook Form Multipart File Uploads (ClarityDev)](https://claritydev.net/blog/react-hook-form-multipart-form-data-file-uploads) — MEDIUM confidence, React Hook Form + FormData pattern
- [Fix multipart/form-data with fetch (The Valley of Code)](https://thevalleyofcode.com/fix-formdata-multipart-fetch/) — HIGH confidence, Content-Type header omission requirement
- ACETrakx Mobile API OpenAPI 3.1.0 spec — HIGH confidence (primary source for all endpoint details)
- Existing codebase analysis (`src/pages/`, `src/data/mockData.ts`, `src/components/`) — HIGH confidence (direct code inspection)

---
*Feature research for: React SPA API integration (ACETrakx Mobile API)*
*Researched: 2026-02-25*
