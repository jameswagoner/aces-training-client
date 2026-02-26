# Pitfalls Research

**Domain:** React/TypeScript SPA — mock data to REST API migration with JWT auth, signed URLs, and file uploads
**Researched:** 2026-02-25
**Confidence:** HIGH (codebase analysis + official docs + community post-mortems)

---

## Critical Pitfalls

### Pitfall 1: Concurrent 401s Trigger Multiple Simultaneous Token Refreshes

**What goes wrong:**
The dashboard, training page, and sidebar all fire multiple React Query requests simultaneously on mount (`/user/profile`, `/modules`, `/certificates`, `/user/team-ranking`). If the access token has just expired, all four requests return 401 at the same time. Without a refresh lock, the Axios interceptor triggers four parallel refresh calls — each using the same refresh token. The backend (Laravel) rotates the refresh token on use, so only the first refresh succeeds. The remaining three get 401 back with an already-consumed token, and the user is force-logged out despite having a valid session.

**Why it happens:**
The natural implementation is: "if 401, call refresh, retry". Developers write this and test it with a single request. It works fine. They never test the scenario where five queries fire simultaneously after the token expires mid-session.

**How to avoid:**
Use a shared `isRefreshing` flag and a queue of pending requests in the Axios interceptor:

```typescript
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(originalRequest);
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const newToken = await refreshAccessToken();
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axiosInstance(originalRequest);
      } catch (err) {
        processQueue(err, null);
        redirectToLogin();
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);
```

**Warning signs:**
- User gets logged out occasionally during heavy navigation, but never when on a single-request page
- Multiple `POST /auth/refresh` calls visible in Network tab when token expires
- Backend logs show refresh token consumed 2-5 times in the same millisecond window

**Phase to address:**
Phase 1 (Auth Layer) — the lock must be in place before any authenticated endpoints are wired up.

---

### Pitfall 2: Signed URL Expiry Kills Video Mid-Stream

**What goes wrong:**
The ACETrakx API returns signed URLs for video (HLS `.m3u8`) and PDF content with a TTL. The HLS player fetches the manifest once on mount, then streams segments independently. If the signed URL is short-lived (e.g., 60 seconds), the manifest URL itself may expire while the user is watching — but HLS.js has already parsed the manifest and cached segment URLs internally. The segment fetch will fail with a 403 because the signed query parameters on each segment URL have expired. The player enters its error-retry loop, exhausts retries, and shows an error to the user mid-training.

A separate but related race condition: the module detail page calls the API to get the module (which includes the signed URL), then the user reads the metadata for 30 seconds before pressing play. If the signed URL TTL is short, the URL is already expired when the player tries to use it.

**Why it happens:**
Developers receive a signed URL from the API and pass it directly to the `VideoPlayer` `src` prop. This works in testing because video loads immediately. In production, slow connections and user hesitation expose the TTL gap. The HLS player has no awareness that its source URL has an expiry.

**How to avoid:**
- Request the signed URL immediately before playback begins, not when the page loads. Wire the "Start Training" button to first call the API for a fresh URL, then set it on the player.
- Cache the signed URL in React Query with a `staleTime` shorter than the URL TTL (e.g., if TTL is 300s, set `staleTime: 240000`).
- For the `VideoPlayer` component: do not use a signed URL as the default `src` on mount. Pass `src` only after the user initiates playback.
- Consider requesting a fresh URL on HLS error if the error type is network/403.

**Warning signs:**
- Video plays in dev (fast connection, immediate play) but fails on slow mobile connections
- HLS error overlay appears mid-video after about the URL's TTL duration
- Network tab shows 403 responses on `.ts` segment files after initial successful manifest load
- Users report "video stopped halfway through" on longer modules

**Phase to address:**
Phase 2 (Module Content) — signed URL fetching strategy must be decided before the VideoPlayer receives real API URLs.

---

### Pitfall 3: Frontend TypeScript Types Don't Match API Response Shapes

**What goes wrong:**
The current `src/types/training.ts` was written to match the mock data structure, not the ACETrakx API. Key mismatches documented in `PROJECT.md`:

- **IDs**: Frontend types use `id: string`; API returns integer IDs. TypeScript won't catch this at runtime — `module.id === "5"` silently fails because the API sends `5` (number).
- **Form data key**: Mock submission uses `formData`; API expects `responses`.
- **Incident fields**: Mock has `date` + `time` as separate strings; API expects `occurred_at` as a datetime. Mock sends `incidentType`; API may use snake_case `incident_type`.
- **Pagination**: Mock returns flat arrays; API returns `{ data: [], links: {}, meta: { current_page, last_page, total } }`. Every page that maps over `mockModules` will silently receive `undefined` when the API response comes back.
- **Snake_case vs camelCase**: Laravel returns `snake_case`; frontend uses `camelCase`. Fields like `form_id`, `schema_version`, `field_key` in API vs `formId`, `schemaVersion`, `field_key` in types. The mixed convention (`field_key` is already snake_case in `FormField`) suggests inconsistency that will produce silent failures.

**Why it happens:**
Mock data was written to match what the frontend needed, not what the backend returns. When the API goes live, TypeScript types give false confidence — the types compile but the runtime shapes don't match.

**How to avoid:**
- Define a separate `APIResponse<T>` type layer: raw types that exactly mirror the API spec (snake_case, integer IDs, nested pagination), plus a transformation layer that maps them to the frontend `TrainingModule` types.
- Write explicit transformer functions: `function toTrainingModule(raw: APIModule): TrainingModule { ... }` — these are the right place to catch shape mismatches.
- Add a Zod schema that validates API responses at the boundary (the API client layer). Validation failures surface immediately with descriptive errors rather than `undefined is not an object` deep in a component.
- Alternatively, use `axios-case-converter` or `humps` to auto-convert snake_case to camelCase at the Axios response interceptor level — but this must be done before writing any API integration code, not added later.

**Warning signs:**
- Paginated list pages show blank content but no errors (components received `undefined` instead of an array)
- Module IDs in URL params don't match API-returned IDs (string `"5"` vs number `5`)
- Form submission fields arrive at the API with wrong key names, returning 422 validation errors
- Quiz question IDs don't match what the API expects in the quiz submission payload

**Phase to address:**
Phase 1 (Auth Layer) and Phase 2 (Module Content) — the API response transformer pattern must be established before any data-fetching hooks are written.

---

### Pitfall 4: Form Images and Incident Photos Still Sent as Base64

**What goes wrong:**
Both `ModuleForm.tsx` and `IncidentReportForm.tsx` currently convert images to base64 using `FileReader.readAsDataURL()`. The ACETrakx API expects multipart/form-data (`Content-Type: multipart/form-data`). Sending base64 strings in a JSON body will return a 422 validation error from Laravel's file validator. This is a contract-breaking mismatch — base64 cannot be passed as a substitute for multipart even if the field names match.

Additionally, `IncidentReportForm.tsx` uses an uncontrolled HTML form (`<form onSubmit={...}>`) with DOM form elements (`document.getElementById` style implicit access via native form submission). Serializing this into a FormData object requires a different approach than the current `useState`-based `ModuleForm`.

**Why it happens:**
Base64 is easy to implement for preview (just set an `<img src={...}>`). The current mock API "accepts" base64 because there's no server validating the shape. When the real API enforces multipart, the behavior silently fails with a validation error that may look like a network issue.

**How to avoid:**
Replace the `FileReader.readAsDataURL()` pattern with a two-stage upload:
1. When the user selects a file, POST it immediately to the upload endpoint (or queue it for the form submission).
2. Collect the returned `fileKey` values (e.g., `uploads/abc123.jpg`).
3. On form/incident submission, send `fileKey` values as part of the JSON payload, or construct a `FormData` object with the actual `File` objects.

For `ModuleForm`, the `photos` state in `useState<Record<string, string[]>>` must change from storing base64 strings to storing `File` objects (for submission) and object URLs (for preview via `URL.createObjectURL(file)`). Object URLs must be revoked on component unmount.

For `IncidentReportForm`, the `photos` state must similarly change to `File[]`.

**Warning signs:**
- API returns 422 when submitting forms with images, but the same form submits successfully without images
- Laravel logs show `The photos field must be a file` validation error
- Network tab shows the request Content-Type is `application/json` instead of `multipart/form-data`
- Base64 strings appear in the JSON request body: `"photos": ["data:image/jpeg;base64,/9j/4AA..."]`

**Phase to address:**
Phase 4 (Form Submission) — the image state type must be updated to `File` objects from the start of that phase before any other submission wiring.

---

### Pitfall 5: Pages Directly Importing mockData Break Incrementally as Mock Data Is Removed

**What goes wrong:**
Five pages currently import directly from `@/data/mockData`:
- `DashboardPage` imports `mockUser`, `mockModules`, `mockCertificates`
- `ModuleDetailPage` imports `mockModules`
- `TrainingPage` imports `mockModules`
- `ProfilePage` imports `mockUser`, `mockCertificates`
- `SafetyPage` imports `safetyReferences`

If the API integration is done incrementally (replacing one page at a time), the remaining pages still reference mock data. This creates a dangerous illusion: pages look like they're working because mock data fills them, but the real API data is only on some pages. Module status shown on the dashboard (`mockModules`) will be out of sync with the real status on the detail page (API data). Progress tracked on the detail page won't update the dashboard's mock progress bar.

The temptation is to leave mock data in place as a fallback. Do not do this. The project decision is "replace mock data completely (no fallback)."

**Why it happens:**
Incremental migration is the practical approach, but without a clear boundary, pages on mock data and pages on API data start serving conflicting information. The app appears to work but shows stale/fake data on some screens.

**How to avoid:**
- Migrate in vertical slices: pick one page, wire all its data to the API, and remove its mock imports atomically in the same PR.
- After each page is migrated, run a grep: `grep -r "mockData" src/pages/` — it should only match unmigrated pages.
- The module detail page and dashboard **must** be migrated in the same phase, because they share module status state. A user completing a module on the detail page must see updated status on the dashboard.
- Delete `src/data/mockData.ts` in the final cleanup phase — the file's absence will cause compile errors on any remaining mock imports, making forgotten references impossible to miss.

**Warning signs:**
- Dashboard shows module as "pending" but module detail page shows "complete"
- Completing a module doesn't update the progress ring on the dashboard
- Certificates list is empty on the profile page but appears on the API via curl

**Phase to address:**
Phase 2 (Module Content) and Phase 3 (Dashboard & Profile) — coordinate these together and delete `mockData.ts` at the end of Phase 3.

---

### Pitfall 6: React Query Cache Not Invalidated After Module Completion

**What goes wrong:**
When a user completes a module (video watched + quiz passed), the app calls `POST /modules/:id/complete`. This mutates backend state: the module's status changes to `complete`, a certificate is created. But the React Query cache still holds the old `GET /modules` response with `status: "in_progress"`. The dashboard re-renders from cache, shows the module as still in-progress, and the certificate doesn't appear.

The same problem applies across multiple endpoints: completing a module should invalidate:
- `['modules']` — the list query
- `['modules', id]` — the specific module's detail query
- `['certificates']` — the certificate list just gained an entry
- `['user', 'profile']` — `completedModules` count just incremented

Invalidating only the immediate query is the most common mistake.

**Why it happens:**
Developers call `queryClient.invalidateQueries({ queryKey: ['modules', id] })` after the mutation and think they're done. The list query (`['modules']`) and certificate query (`['certificates']`) use different keys and don't automatically invalidate. React Query cache is query-key-local by default.

**How to avoid:**
Design a query key hierarchy up-front:
```typescript
const queryKeys = {
  modules: () => ['modules'] as const,
  module: (id: string) => ['modules', id] as const,
  certificates: () => ['certificates'] as const,
  userProfile: () => ['user', 'profile'] as const,
  teamRanking: () => ['user', 'team-ranking'] as const,
};
```

In the `useCompleteModule` mutation's `onSuccess`:
```typescript
await queryClient.invalidateQueries({ queryKey: queryKeys.modules() });
await queryClient.invalidateQueries({ queryKey: queryKeys.module(moduleId) });
await queryClient.invalidateQueries({ queryKey: queryKeys.certificates() });
await queryClient.invalidateQueries({ queryKey: queryKeys.userProfile() });
```

Define this invalidation mapping before writing any mutations, not as a fix after seeing stale data in QA.

**Warning signs:**
- Progress ring on dashboard doesn't update after completing a module
- Module still shows as "in_progress" on the training list after completion
- Certificate list doesn't show the new certificate until page refresh
- `completedModules` count in the profile header doesn't update

**Phase to address:**
Phase 2 (Module Content) — define query key structure in Phase 1, enforce the full invalidation list at every mutation in Phase 2-4.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Storing JWT access token in `localStorage` | Token survives page refresh without re-auth; simple to implement | Vulnerable to XSS — any injected script reads and exfiltrates the token; OWASP recommends against this | Never for production. Store access token in memory (React state/context) + refresh token in HttpOnly cookie. |
| Using `any` types for API response shapes | Skips writing transformer types; faster initial iteration | TypeScript provides no protection at the API boundary; type mismatches cause runtime errors with no compile-time warning | Acceptable during early spike/POC only — must be replaced before the phase is marked complete |
| Keeping base64 photo encoding with a server-side decode step | Avoids rewriting the file upload UI; single request for form + photos | 33% larger payload; Laravel validator won't accept base64 as `file` type; multipart is required by the API contract | Never — the API contract requires multipart |
| Client-side quiz answer validation (keeping the current `correctAnswer` field in types) | Quiz works without API call; faster feedback | Exposes correct answers in the API response / frontend bundle; server-side validation is bypassed; quiz can be cheated | Never once API integration is done. Server should be the sole truth for correct answers. |
| Leaving `mockData.ts` as a fallback during migration | Pages that haven't been migrated yet continue to work | Mixed data sources produce inconsistent UI state across pages; makes it impossible to test end-to-end flows | Acceptable only within a single migration phase — deleted at phase completion |
| Debouncing progress updates on the frontend only | Reduces API call frequency | If debounce logic is wrong, progress updates may be lost entirely (debounce is reset too often in HLS timeupdate) | Acceptable — but use `useCallback` + `useRef` for the debounce, not a new function on every render |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| ACETrakx JWT auth | Sending `Authorization: Bearer undefined` before auth state is initialized (React Query fires on mount before the auth context has loaded the stored token) | Check for token existence before enabling queries: `enabled: !!accessToken` on all authenticated queries |
| Laravel pagination | Treating the API response as a flat array: `const modules = data` — when the real response is `{ data: [...], meta: {...}, links: {...} }`, this sets `modules` to the wrapper object, and `modules.map(...)` throws | Always destructure: `const { data: modules, meta } = response` — add a Zod schema to enforce the `{ data, meta, links }` envelope |
| ACETrakx module IDs | Comparing module ID from URL params (string `"5"`) with API-returned integer ID (`5`). React Router `useParams()` always returns strings. `module.id === id` fails silently. | Either normalize all IDs to strings in the transformer (`id: String(raw.id)`), or use `==` loose equality as a temporary fix (prefer normalization) |
| Multipart form submission | Building FormData then adding `Content-Type: multipart/form-data` manually to the Axios request headers | Do NOT set Content-Type manually for multipart. Axios/browser sets it automatically with the correct boundary. Manual override breaks the boundary: `Content-Type: multipart/form-data; boundary=----FormBoundaryXXX` |
| Signed URL refresh | Fetching a signed URL at component mount time, storing it in component state, then passing it to VideoPlayer — URL expires while user is reading the module description | Fetch the signed URL in a query with appropriate `staleTime`, or fetch it lazily when the user presses play |
| OTP auth flow | SMS OTP input using a generic `<input type="text">` — on mobile, this shows an alphabetic keyboard. Workers need to enter a 6-digit code. | Use `<input type="tel" inputMode="numeric" pattern="[0-9]*">` or shadcn/ui's `InputOTP` component (already installed at `src/components/ui/input-otp.tsx`) |
| React Query + auth redirect | React Query's retry logic retrying 401 responses before the token refresh interceptor runs, causing 2-3 unnecessary retries | Set `retry: false` on authenticated queries (the Axios interceptor handles retry logic itself); or set `retry: (count, error) => error.status !== 401` |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Firing `POST /modules/:id/progress` on every HLS `timeupdate` (4-15 times/second) | API receives thousands of progress calls per minute per user; backend rate-limits or slows down; network tab shows constant POST requests during playback | Debounce to at most once every 5-10 seconds: `const debouncedProgress = useRef(debounce((pct) => progressMutation.mutate(pct), 8000))` | Immediately on real API — mock data never fired this |
| Using `useQuery` for the module list without `staleTime`, then navigating back and forth | Every return to the training list page triggers a refetch; users see loading flickers on fast connections | Set `staleTime: 60000` (1 minute) for module list — module assignments don't change mid-session | Noticeable on first-load of training list after any navigation |
| Loading the full module with `questions` array on every list card | Module list endpoint returns all questions for quiz modules; each card renders quiz count but never uses the full question data until detail page | Ensure list endpoint (`GET /modules`) omits `questions` array, or strip it in the transformer. Only `GET /modules/:id` should include full question data. | Adds ~10KB per module to the list response; at 20 modules, that's 200KB extra payload |
| Not lazy-loading ModuleDetailPage (includes VideoPlayer + HLS.js) | HLS.js (~70KB gzipped) loads on every page including Dashboard and Safety page | `const ModuleDetailPage = React.lazy(() => import('./pages/ModuleDetailPage'))` — Vite code-splits automatically | Affects TTI on all pages immediately after deployment |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Storing JWT access token in `localStorage` | XSS attack reads `localStorage.getItem('accessToken')` and exfiltrates token; attacker impersonates user for token lifetime | Store access token in memory (Zustand store or React context); store refresh token in HttpOnly cookie if backend supports it; otherwise use short-lived access tokens (~15 min) and accept re-auth on refresh |
| Not clearing auth state on logout | Old access token remains in memory/state; navigating to protected routes after logout still succeeds if token hasn't expired | On logout: clear React Query cache (`queryClient.clear()`), clear all stored tokens, redirect to login; add `beforeunload` handler if tokens are in memory |
| Including `correctAnswer` field in frontend types and API responses | Client has correct answers for all quiz questions — quiz can be bypassed by inspecting network responses | Strip `correctAnswer` from the `QuizQuestion` type for display purposes; only use it after server-side validation confirms the submitted answers |
| Submitting quiz answers to the API in an unencrypted predictable format | Determined users can see the answer payload format and manipulate it | The API must be the source of truth — sending `{"q1": 2}` is fine, but the server must validate that `2` is actually correct |
| Not validating file types before upload | Malicious files uploaded under image MIME type | Validate MIME type from actual file content (magic bytes), not file extension; enforce `accept="image/*"` on the file input AND validate on the server |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No loading state while signed URL is being fetched before video playback | User taps "Start Training", nothing happens for 1-2 seconds, taps again (now in unintended state) | Show a spinner/loading indicator on the Start Training button while the signed URL query is resolving; disable the button during the fetch |
| Showing generic "Error" on API failures without actionable messages | Construction workers on job sites have limited connectivity; a generic error gives them no path forward | Map common error states: 401 → redirect to login; 403 → "You don't have access"; 404 → "Module not found, contact your supervisor"; network error → "Check your connection and try again" |
| Progress bar on module detail reset to 0 when navigating back then forward | The `videoProgress` state is component-local — navigating away destroys it | Initialize `videoProgress` from the module's API `progress` field: `const [videoProgress, setVideoProgress] = useState(module.progress)` |
| Submitting the incident form clears all fields even if submission fails | Worker must re-enter everything after a network failure | Only clear the form in the mutation's `onSuccess`, not in `onSettled`. Show the error inline; preserve form state on failure. |
| OTP code field not auto-submitting when 6 digits are entered | Workers fat-finger the Submit button when holding a phone with gloves | Auto-submit when `value.length === 6` and all characters are digits; reduce friction for field workers |

---

## "Looks Done But Isn't" Checklist

- [ ] **Auth token refresh lock:** Multiple simultaneous 401 responses cause only one refresh call — verify with Network throttling + two simultaneous requests
- [ ] **Signed URL fetch timing:** Signed URL is fetched immediately before playback begins, not at page load — verify by opening module detail and waiting 60 seconds before pressing play
- [ ] **Pagination handled:** Module list destructures `response.data` not `response` — verify Training page shows correct modules when API returns `{ data: [], meta: {} }`
- [ ] **Module ID type normalization:** Navigating to `/module/5` finds the module where `id` came from the API as integer `5` — verify URL param comparison works
- [ ] **Cache invalidated on completion:** After completing a module, Dashboard progress ring and module list status update without page refresh
- [ ] **File upload uses multipart:** Network tab shows `Content-Type: multipart/form-data` (with boundary) on form/incident submission — NOT `application/json` with base64
- [ ] **Mock data fully removed:** `grep -r "mockData\|mockUser\|mockModules\|mockCertificates" src/` returns zero matches
- [ ] **OTP input keyboard:** On mobile, the OTP code input shows a numeric keypad — test on real iOS and Android device
- [ ] **Refresh token rotation on rotation:** After a refresh, the old refresh token is discarded — verify that rapid page reload twice in a row doesn't log the user out
- [ ] **Video progress debounced:** Network tab shows `POST /modules/:id/progress` fires at most once per ~8 seconds during playback, not on every timeupdate
- [ ] **Incident form state preserved on error:** If the API call fails, the form stays filled — verify by submitting with network disabled
- [ ] **React Query retry disabled for 401:** Authenticated queries do not retry 401 responses before the interceptor runs — verify in Network tab

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Concurrent 401 refresh (Pitfall 1) | MEDIUM | Add `isRefreshing` flag + queue to the Axios interceptor. Requires careful testing with artificial token expiry. |
| Signed URL expiry mid-stream (Pitfall 2) | MEDIUM | Move signed URL fetch to just-before-playback. Add `staleTime` shorter than TTL. Requires coordination with VideoPlayer `src` prop flow. |
| Type/shape mismatches (Pitfall 3) | HIGH | Write API response types + transformer functions for every endpoint. Add Zod validation. This is foundational and affects every query. |
| Base64 vs multipart images (Pitfall 4) | MEDIUM | Change `photos` state from `string[]` to `File[]`. Update preview to use `URL.createObjectURL()`. Update submission to construct `FormData`. |
| Mock data conflicts with API data (Pitfall 5) | LOW | Migrate pages in vertical slices; delete `mockData.ts` at phase end. TypeScript compile errors catch any forgotten imports. |
| Cache invalidation gaps (Pitfall 6) | LOW | Define `queryKeys` object up-front. Review every `mutate()` call and add missing `invalidateQueries` calls. Test by observing UI after each mutation type. |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Concurrent 401 refresh (Pitfall 1) | Phase 1: Auth Layer | Network tab shows only 1 refresh call when 5 simultaneous queries get 401 |
| Signed URL expiry (Pitfall 2) | Phase 2: Module Content | Wait 60s after page load, press play — video starts successfully |
| Type/shape mismatches (Pitfall 3) | Phase 1: Auth Layer (establish pattern) + all subsequent phases | All API responses validated by Zod at the client boundary; no runtime `undefined` errors in console |
| Base64 vs multipart (Pitfall 4) | Phase 4: Form Submission | Network tab shows multipart Content-Type; API returns 200 not 422 |
| Mock data conflicts (Pitfall 5) | Phase 2-3: Module Content + Dashboard | `grep -r "mockData" src/pages/` returns empty after Phase 3 |
| Cache invalidation gaps (Pitfall 6) | Phase 2: Module Content | Complete a module; verify dashboard, list, certificates, profile all update without refresh |
| Access token in localStorage | Phase 1: Auth Layer | DevTools shows no JWT in localStorage or sessionStorage after login |
| Multipart Content-Type override | Phase 4: Form Submission | No manual `Content-Type` header set on FormData requests |
| Video progress API flooding | Phase 2: Module Content | Network tab shows at most 1 progress POST per 8 seconds |
| OTP numeric keyboard | Phase 1: Auth Layer | Test on physical mobile device before phase is marked complete |
| React Query retry on 401 | Phase 1: Auth Layer | `retry: false` or status-aware retry config on all authenticated queries |

---

## Sources

- [Bulletproofing React App: JWT Refresh Tokens Across Parallel Mutations](https://medium.com/@darius-marlowe/bulletproofing-your-react-app-handling-jwt-refresh-tokens-across-parallel-mutations-without-race-4c0fce9d6cbd) — MEDIUM confidence (community post-mortem, 2024)
- [Efficient Refresh Token Implementation with React Query and Axios](https://dev.to/elmehdiamlou/efficient-refresh-token-implementation-with-react-query-and-axios-f8d) — MEDIUM confidence (dev.to, verified against pattern)
- [Handling Refresh Token for Multiple Requests in React](https://andreyka26.com/handling-refreshing-token-on-multiple-requests-using-react) — MEDIUM confidence
- [Mux: Best Practices for Video Playback 2025](https://www.mux.com/articles/best-practices-for-video-playback-a-complete-guide-2025) — HIGH confidence (authoritative vendor)
- [Mux: Signed URLs for Secure Video Playback](https://www.mux.com/articles/securing-video-playback-with-signed-urls) — HIGH confidence (authoritative vendor)
- [TanStack Query Docs: Query Invalidation](https://tanstack.com/query/v5/docs/framework/react/guides/query-invalidation) — HIGH confidence (official documentation)
- [React Query Cache Invalidation: Why Your UI Doesn't Update](https://medium.com/@kennediowusu/react-query-cache-invalidation-why-your-mutations-work-but-your-ui-doesnt-update-a1ad23bc7ef1) — MEDIUM confidence
- [JWT Storage Security: Developer's Guide](https://www.descope.com/blog/post/developer-guide-jwt-storage) — HIGH confidence (security vendor documentation)
- [OWASP: Session Management — localStorage vs Cookies](https://workos.com/blog/secure-jwt-storage) — HIGH confidence (OWASP-aligned source)
- [Axios Case Converter for Snake/Camel Conversion](https://www.bigbinary.com/blog/axios-case-conversion) — MEDIUM confidence
- [How to Deal with Case Mismatch Between Django and React](https://www.hacksoft.io/blog/how-to-deal-with-cases-mismatch-between-django-and-react) — MEDIUM confidence (pattern generalizes to Laravel)
- [Refine: Multipart File Upload with React Hook Form](https://refine.dev/blog/how-to-multipart-file-upload-with-react-hook-form/) — MEDIUM confidence
- Codebase analysis: `src/data/mockData.ts`, `src/types/training.ts`, `src/pages/ModuleDetailPage.tsx`, `src/pages/DashboardPage.tsx`, `src/components/ModuleForm.tsx`, `src/components/IncidentReportForm.tsx`, `src/components/video-player/VideoPlayer.tsx`, `.planning/PROJECT.md` — HIGH confidence (direct source inspection)

---
*Pitfalls research for: mock data to REST API migration — ACES Training Client v2.0*
*Researched: 2026-02-25*
