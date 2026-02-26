# Phase 7: Authentication Flow - Research

**Researched:** 2026-02-25
**Domain:** SMS OTP login, session persistence, route guards, logout, and transparent token refresh
**Confidence:** HIGH

## Summary

Phase 7 builds the user-facing authentication flow on top of the API client infrastructure established in Phase 6. The existing `src/lib/auth.ts` provides token storage functions (`setTokens`, `clearTokens`, `getAccessToken`, `getRefreshToken`, `refreshAccessToken`) and `src/lib/api-client.ts` provides the Axios instance with JWT interceptors and the concurrent 401 refresh queue. Phase 7 does not touch these files -- it builds on top of them.

The phase delivers five capabilities: (1) an SMS OTP login UI that replaces the current mock magic-link flow in `LoginPage.tsx`, (2) an `AuthContext` React context that provides auth state (`user`, `isAuthenticated`, `isLoading`) and actions (`login`, `logout`) to the entire component tree, (3) a session bootstrap mechanism that restores authentication on page refresh by calling the refresh endpoint when a refresh token exists in localStorage, (4) a `ProtectedRoute` wrapper component that redirects unauthenticated users to the login page via `<Navigate to="/" replace />`, and (5) a logout function that clears tokens, clears the React Query cache, and redirects to the login page.

The critical technical challenge is session bootstrap on page refresh. Because the access token is stored in memory (module-scoped variable in `auth.ts`), it is lost on every page reload. When the user reopens the app, the `AuthContext` must detect the refresh token in localStorage, call the refresh endpoint to obtain a new access token, and transition from a loading state to an authenticated state -- all before any protected route renders or any API call fires. A loading screen must be shown during this bootstrap period to prevent the user from seeing a flash of the login page.

**Primary recommendation:** Create `AuthContext` with session bootstrap, convert `LoginPage` to a two-step OTP flow (phone entry then 6-digit code entry using the existing `input-otp` component), add a `ProtectedRoute` layout component, wrap protected routes in `App.tsx`, and implement logout with `queryClient.clear()`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FLOW-01 | User can enter phone number and receive SMS OTP code | LoginPage two-step flow: phone entry form calls `POST /auth/otp/send` with `{ phone }`. Uses existing `Input` component for phone field. Success transitions to OTP entry step. |
| FLOW-02 | User can enter 6-digit OTP code to authenticate and receive JWT tokens | OTP step uses existing `input-otp` component (`InputOTP`, `InputOTPGroup`, `InputOTPSlot`) with `maxLength={6}` and `onComplete` callback. Calls `POST /auth/otp/verify` with `{ phone, code }`. Response returns `ApiAuthResponse` (`access_token`, `refresh_token`, `user`). Tokens stored via `setTokens()`, user set in AuthContext, navigate to `/dashboard`. |
| FLOW-03 | User session persists across page refresh via refresh token in localStorage | AuthContext bootstrap: on mount, checks `getRefreshToken()`. If present, calls `refreshAccessToken()` to obtain new access token. If successful, fetches user profile via `GET /users/me` and sets authenticated state. If refresh fails, clears tokens and shows login. A loading state prevents flash-of-login. |
| FLOW-04 | Unauthenticated users are redirected to login page via route guards | `ProtectedRoute` component uses React Router v7's `<Navigate to="/" replace />` for unauthenticated users and `<Outlet />` for authenticated users. All protected routes wrapped in a layout route in `App.tsx`. |
| FLOW-05 | User can log out, clearing tokens and React Query cache | Logout function: calls `clearTokens()` from `auth.ts`, calls `queryClient.clear()` to remove all cached data, sets user to null in AuthContext, navigates to `/`. The logout button exists somewhere in the app UI (Profile page or header). |
| FLOW-06 | Expired access token is transparently refreshed without user interaction | Already implemented in Phase 6 (`api-client.ts` response interceptor). Phase 7 ensures the refreshed token updates the AuthContext if needed, and that the `window.location.href = '/'` redirect in the interceptor's catch block is replaced with AuthContext-driven logout to avoid full page reload. |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-router-dom | 7.13.0 (existing) | Route guards via `Navigate`, `Outlet`, layout routes | Already installed. v7 supports layout routes for wrapping protected children with `<Outlet />`. No additional routing library needed. |
| input-otp | 1.4.2 (existing) | 6-digit OTP input component | Already installed with shadcn/ui wrapper at `src/components/ui/input-otp.tsx`. Provides `InputOTP`, `InputOTPGroup`, `InputOTPSlot`. Has `maxLength`, `onComplete`, `value`, `onChange`, `inputMode`, and built-in `autocomplete="one-time-code"` for OS-level SMS autofill. |
| @tanstack/react-query | 5.83.0 (existing) | `queryClient.clear()` for logout cache clearing | Already installed and configured. `clear()` removes all queries and mutations from cache. Used during logout. |
| axios | 1.13.5 (existing) | API calls for OTP send/verify endpoints | Already installed with interceptors. Login API calls use `apiClient` for the OTP endpoints. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None required | -- | Auth context | React.createContext + useContext. No auth library needed for this simple JWT + context pattern. |
| None required | -- | Phone formatting | Phone number sent as-is to the backend. Backend normalizes to E.164. Client-side formatting is cosmetic only. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| React Context for auth state | Zustand or Jotai | Adds a dependency for a single piece of global state (user object + isAuthenticated boolean). React Context is sufficient and dependency-free. |
| `queryClient.clear()` on logout | `queryClient.removeQueries()` selectively | Selective removal is more granular but requires enumerating all user-specific query keys. `clear()` is simpler and correct -- on logout, ALL cached data belongs to the previous user and must be removed. |
| `window.location.href = '/'` for forced logout | AuthContext-driven `navigate('/')` | The current interceptor uses `window.location.href` which causes a full page reload. Phase 7 should provide a `forceLogout` callback that the interceptor can call to clear state and navigate without a reload. This requires exposing a module-scoped callback that the interceptor can invoke. |

**Installation:**

No new packages required. All dependencies are already installed.

## Architecture Patterns

### Recommended Project Structure

```
src/
  contexts/
    AuthContext.tsx       # Auth state provider: user, isAuthenticated, isLoading, login, logout
  components/
    ProtectedRoute.tsx   # Route guard: redirects to "/" if not authenticated
  pages/
    LoginPage.tsx        # Modified: two-step OTP flow (phone entry -> code entry)
  lib/
    auth.ts              # Existing: token storage (unchanged)
    api-client.ts        # Existing: Axios instance (minor update: replace window.location.href with callback)
```

### Pattern 1: AuthContext with Session Bootstrap

**What:** A React context that holds the current user, authentication status, and a loading flag. On mount, it checks for a refresh token in localStorage and attempts to restore the session by calling the refresh endpoint.

**When to use:** Wrap the entire app inside `<AuthProvider>` in `App.tsx`, above `BrowserRouter` but inside `QueryClientProvider`.

**Example:**

```typescript
// src/contexts/AuthContext.tsx
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  setTokens,
  clearTokens,
  getRefreshToken,
  refreshAccessToken,
  getAccessToken,
} from '@/lib/auth';
import { transformUserProfile } from '@/lib/transformers';
import type { UserProfile } from '@/types/training';
import type { ApiAuthResponse, ApiUserProfile } from '@/types/api';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, apiUser: ApiUserProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const logout = useCallback(() => {
    clearTokens();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const login = useCallback(
    (accessToken: string, refreshToken: string, apiUser: ApiUserProfile) => {
      setTokens(accessToken, refreshToken);
      setUser(transformUserProfile(apiUser));
    },
    []
  );

  // Session bootstrap: restore auth state on page load
  useEffect(() => {
    const bootstrap = async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        await refreshAccessToken();
        // Fetch user profile with the new access token
        const { data } = await apiClient.get<ApiUserProfile>('/users/me');
        setUser(transformUserProfile(data));
      } catch {
        clearTokens();
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, isLoading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
```

Source: [Predictable React authentication with the Context API](https://blog.finiam.com/blog/predictable-react-authentication-with-the-context-api), [JWT Authentication in React: Secure Routes, Context, and Token Handling](https://www.syncfusion.com/blogs/post/implement-jwt-authentication-in-react)

### Pattern 2: ProtectedRoute with Layout Route

**What:** A component that checks `isAuthenticated` from `AuthContext`. If authenticated, renders `<Outlet />` for nested child routes. If not, renders `<Navigate to="/" replace />` to redirect to the login page. Shows a loading indicator during session bootstrap.

**When to use:** As a layout route in `App.tsx` wrapping all authenticated routes.

**Example:**

```typescript
// src/components/ProtectedRoute.tsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    // Show loading screen during session bootstrap
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
```

Source: [React Router 7: Private Routes](https://www.robinwieruch.de/react-router-private-routes/), [Building Reliable Protected Routes with React Router v7](https://dev.to/ra1nbow1/building-reliable-protected-routes-with-react-router-v7-1ka0)

### Pattern 3: Two-Step OTP Login Flow

**What:** The LoginPage has two steps: (1) phone number entry, (2) 6-digit OTP code entry. Step 1 calls `POST /auth/otp/send`, step 2 calls `POST /auth/otp/verify`. The existing `LoginPage.tsx` already has a two-step structure (`step: "phone" | "sent"`) but uses a simulated magic link. This is converted to a real OTP flow.

**When to use:** The login page, accessible at `/` (Index.tsx renders LoginPage).

**Example:**

```typescript
// Step 2: OTP entry (in LoginPage.tsx)
<InputOTP
  maxLength={6}
  value={otp}
  onChange={setOtp}
  onComplete={handleVerifyOtp}
>
  <InputOTPGroup>
    <InputOTPSlot index={0} />
    <InputOTPSlot index={1} />
    <InputOTPSlot index={2} />
  </InputOTPGroup>
  <InputOTPSeparator />
  <InputOTPGroup>
    <InputOTPSlot index={3} />
    <InputOTPSlot index={4} />
    <InputOTPSlot index={5} />
  </InputOTPGroup>
</InputOTP>
```

Source: [GitHub - guilhermerodz/input-otp](https://github.com/guilhermerodz/input-otp), [input-otp npm](https://www.npmjs.com/package/input-otp)

### Pattern 4: Interceptor Logout Callback

**What:** The current `api-client.ts` response interceptor uses `window.location.href = '/'` when token refresh fails. This causes a full page reload, losing all React state. Phase 7 replaces this with a module-scoped callback function that the AuthContext sets on mount. The interceptor calls this callback instead of doing a hard redirect.

**When to use:** The callback is set once when `AuthProvider` mounts and cleared on unmount.

**Example:**

```typescript
// src/lib/auth.ts -- add near the top
let _onAuthFailure: (() => void) | null = null;

export function setAuthFailureCallback(cb: () => void): void {
  _onAuthFailure = cb;
}

export function clearAuthFailureCallback(): void {
  _onAuthFailure = null;
}

export function onAuthFailure(): void {
  if (_onAuthFailure) {
    _onAuthFailure();
  } else {
    // Fallback if no callback is set (e.g., during bootstrap)
    window.location.href = '/';
  }
}
```

```typescript
// In api-client.ts response interceptor catch block, replace:
//   window.location.href = '/';
// with:
import { onAuthFailure } from './auth';
onAuthFailure();
```

```typescript
// In AuthContext.tsx useEffect:
useEffect(() => {
  setAuthFailureCallback(() => logout());
  return () => clearAuthFailureCallback();
}, [logout]);
```

### Pattern 5: Login Page Route Guard (Reverse Protection)

**What:** The login page (`/`) should redirect authenticated users to `/dashboard`. This prevents logged-in users from seeing the login form.

**When to use:** In `LoginPage.tsx` or via a route configuration check.

**Example:**

```typescript
// At the top of LoginPage component:
const { isAuthenticated, isLoading } = useAuth();
const navigate = useNavigate();

useEffect(() => {
  if (!isLoading && isAuthenticated) {
    navigate('/dashboard', { replace: true });
  }
}, [isAuthenticated, isLoading, navigate]);
```

### Anti-Patterns to Avoid

- **Putting auth state in React Query:** Auth state (current user, tokens) is synchronous imperative state, not server-fetched cache. Using `useQuery` for auth creates circular dependencies -- you need auth to make queries, but auth itself would be a query. Use React Context for auth state.
- **Calling `refreshAccessToken()` from components:** The refresh mechanism is handled by the Axios interceptor. Components should never call refresh directly. They interact with auth only through `useAuth()`.
- **Showing login page flash during bootstrap:** If the `ProtectedRoute` renders before the session bootstrap completes, the user briefly sees the login page before being redirected to the dashboard. The `isLoading` state in AuthContext must gate all rendering until bootstrap completes.
- **Navigating with `window.location.href`:** This causes a full page reload, destroying all React state including the QueryClient cache. Use React Router's `navigate()` or `<Navigate />` for all client-side navigation.
- **Storing user profile in localStorage:** The user profile is derived from the auth response or a profile fetch. It belongs in React Context (memory), not localStorage. On page refresh, it is re-fetched as part of the session bootstrap.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| OTP input field | Six individual `<input>` elements with manual focus management | `input-otp` library via `InputOTP` component | Focus management between inputs, paste handling, mobile keyboard, and `autocomplete="one-time-code"` are deceptively complex. The library handles all edge cases. Already installed. |
| Route protection | Manual `if (!user) navigate('/')` in every page component | `ProtectedRoute` layout route with `<Navigate>` and `<Outlet>` | Centralizes the guard in one component. Adding/removing protected routes only requires moving them inside/outside the layout route in `App.tsx`. |
| Session persistence | Custom localStorage serialization of user/token state | Refresh token in localStorage + bootstrap refresh call | Storing the full user object or access token in localStorage is an XSS risk and creates stale data. The refresh token + API call pattern gives fresh data every time. |

**Key insight:** The authentication flow has exactly two API calls (send OTP, verify OTP) and one bootstrap call (refresh token). The complexity is not in the API integration but in the state management: ensuring `isLoading` gates rendering, tokens flow correctly between `auth.ts` and `AuthContext`, and logout clears everything atomically.

## Common Pitfalls

### Pitfall 1: Flash of Login Page on Refresh

**What goes wrong:** User refreshes the page. The `ProtectedRoute` checks `isAuthenticated` which is `false` (bootstrap hasn't completed). The user is redirected to the login page. Half a second later, bootstrap completes, and the user is redirected back to the dashboard. The user sees a visible flash.
**Why it happens:** The `isLoading` state is not checked before rendering. The route guard only checks `isAuthenticated`.
**How to avoid:** The `ProtectedRoute` must check `isLoading` first and show a spinner/loading screen. Only after `isLoading` becomes `false` should it check `isAuthenticated`.
**Warning signs:** Visible redirect flicker on page refresh. The login page briefly appears then disappears.

### Pitfall 2: Infinite Redirect Loop Between Login and Dashboard

**What goes wrong:** The login page redirects authenticated users to `/dashboard`. The dashboard requires authentication and redirects to `/`. If the auth state flickers, this creates an infinite loop.
**Why it happens:** Auth state transitions from `null` -> `loading` -> `authenticated` but the login page's redirect fires during the `loading` phase before `isAuthenticated` is settled.
**How to avoid:** The login page redirect must also check `isLoading`. Only redirect when `!isLoading && isAuthenticated`.
**Warning signs:** Browser URL rapidly alternating between `/` and `/dashboard`. Console warnings about too many re-renders.

### Pitfall 3: QueryClient.clear() Called Before Token Cleanup

**What goes wrong:** On logout, `queryClient.clear()` is called, which triggers all active queries to stop. But if any query was mid-flight and returns a 401, the interceptor tries to refresh, which uses the not-yet-cleared tokens. The refresh succeeds, and the user is re-authenticated after supposedly logging out.
**Why it happens:** Race condition between cache clearing and token clearing.
**How to avoid:** Clear tokens FIRST (`clearTokens()`), THEN clear the query cache (`queryClient.clear()`). The order matters. With tokens cleared, any in-flight 401 refresh will fail (no refresh token), which is the correct behavior for a logging-out user.
**Warning signs:** User clicks logout but some data persists or they end up back on the dashboard.

### Pitfall 4: Session Bootstrap Calls apiClient Before Interceptor Is Ready

**What goes wrong:** The `AuthProvider` calls `apiClient.get('/users/me')` during bootstrap. But the access token was just set by `refreshAccessToken()` in a module-scoped variable. If the request interceptor reads the token before `setTokens()` completes, the request goes out without a token.
**Why it happens:** Timing issue between `setTokens()` in `refreshAccessToken()` and the interceptor reading `getAccessToken()`.
**How to avoid:** This is actually a non-issue with the current implementation because `refreshAccessToken()` is `async` and `setTokens()` is called synchronously inside it before the function returns. The subsequent `apiClient.get()` call happens after `await refreshAccessToken()` completes. The access token is always set before the next request fires. Document this to prevent unnecessary "fixes."
**Warning signs:** None if implemented correctly. If someone refactors `refreshAccessToken()` to be non-blocking, the profile fetch would fail with 401.

### Pitfall 5: OTP Resend Without Cooldown

**What goes wrong:** User clicks "Resend Code" rapidly, flooding the backend with SMS requests. Backend rate-limits or blocks the phone number.
**Why it happens:** No client-side cooldown on the resend button.
**How to avoid:** Add a 30-60 second cooldown timer after sending OTP. Disable the resend button and show a countdown. The STATE.md notes: "OTP rate limiting behavior is unconfirmed -- may need resend countdown in Phase 7."
**Warning signs:** Multiple SMS messages arriving, 429 responses from the API.

## Code Examples

Verified patterns from official sources:

### OTP Send API Call

```typescript
// POST /auth/otp/send
const handleSendOtp = async (phone: string) => {
  const { data } = await apiClient.post('/auth/otp/send', { phone });
  // data: { success: true, message: "OTP sent" }
  // Transition to OTP entry step
};
```

### OTP Verify API Call

```typescript
// POST /auth/otp/verify
const handleVerifyOtp = async (phone: string, code: string) => {
  const { data } = await apiClient.post<ApiAuthResponse>('/auth/otp/verify', {
    phone,
    code,
  });
  // data: { access_token, refresh_token, user: ApiUserProfile }
  login(data.access_token, data.refresh_token, data.user);
  navigate('/dashboard');
};
```

### App.tsx Route Configuration

```typescript
// src/App.tsx -- with protected routes
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/contexts/AuthContext';

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-center" />
        <BrowserRouter>
          <Routes>
            {/* Public route */}
            <Route path="/" element={<Index />} />

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/training" element={<TrainingPage />} />
              <Route path="/module/:id" element={<ModuleDetailPage />} />
              <Route path="/safety" element={<SafetyPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);
```

### Logout Function

```typescript
// Inside AuthContext
const logout = useCallback(() => {
  clearTokens();          // 1. Clear tokens FIRST
  queryClient.clear();    // 2. Clear all cached data
  setUser(null);          // 3. Clear user state
}, [queryClient]);
```

### Session Bootstrap

```typescript
// Inside AuthProvider useEffect
useEffect(() => {
  const bootstrap = async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      setIsLoading(false);
      return;
    }

    try {
      // refreshAccessToken() calls POST /auth/refresh with bare axios
      // and stores the new token pair via setTokens()
      await refreshAccessToken();

      // Fetch user profile with the new access token
      const { data } = await apiClient.get<ApiUserProfile>('/users/me');
      setUser(transformUserProfile(data));
    } catch {
      // Refresh failed (expired refresh token, network error, etc.)
      clearTokens();
    } finally {
      setIsLoading(false);
    }
  };

  bootstrap();
}, []);
```

### Input OTP Component Usage

```typescript
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';

<InputOTP
  maxLength={6}
  pattern={REGEXP_ONLY_DIGITS}
  value={otp}
  onChange={setOtp}
  onComplete={handleVerifyOtp}
>
  <InputOTPGroup>
    <InputOTPSlot index={0} />
    <InputOTPSlot index={1} />
    <InputOTPSlot index={2} />
  </InputOTPGroup>
  <InputOTPSeparator />
  <InputOTPGroup>
    <InputOTPSlot index={3} />
    <InputOTPSlot index={4} />
    <InputOTPSlot index={5} />
  </InputOTPGroup>
</InputOTP>
```

Note: `REGEXP_ONLY_DIGITS` is exported from `input-otp` and restricts input to `[0-9]` only. The `onComplete` callback fires when all 6 digits are entered, enabling auto-submit.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Magic link SMS login | SMS OTP code verification | Current project requirement | LoginPage changes from "send link, wait for redirect" to "send code, enter 6-digit code" |
| `window.location.href` for auth redirect | React Router `<Navigate />` and `navigate()` | Best practice | Avoids full page reload, preserves React state and query cache |
| `queryClient.resetQueries()` on logout | `queryClient.clear()` on logout | TanStack Query v5 | `clear()` removes all data; `resetQueries()` resets to initial state but keeps observers, which could re-fetch with cleared auth |
| Storing user in localStorage | User in React Context, refreshed on bootstrap | Security best practice | localStorage user data can be stale and is an XSS target. Context + API fetch gives fresh, validated data. |

**Deprecated/outdated:**
- `react-query-auth`: Wrapper that combines auth + React Query. Adds unnecessary abstraction for a pattern solvable with a plain `AuthContext`. The library had minimal updates in 2024-2025.
- Magic link flow: The current `LoginPage.tsx` simulates a magic link with `setTimeout`. This is entirely replaced with the OTP flow.

## Open Questions

1. **OTP API endpoint paths**
   - What we know: The ACETrakx API has auth endpoints. The `API_REQUIREMENTS.md` documents `POST /auth/send-login-link` and `POST /auth/verify-token` for a magic link flow, but Phase 7 requirements specify SMS OTP.
   - What's unclear: The exact endpoint paths for OTP. Likely `POST /auth/otp/send` and `POST /auth/otp/verify` based on common API patterns, but unconfirmed.
   - Recommendation: Use `POST /auth/otp/send` and `POST /auth/otp/verify` as assumed paths. These are single-line changes if the paths differ. The `ApiAuthResponse` type in `src/types/api.ts` already defines the verify response shape (`access_token`, `refresh_token`, `user`).

2. **User profile endpoint path**
   - What we know: The `API_REQUIREMENTS.md` documents `GET /user/profile`. The Phase 6 research mentions `GET /users/me`.
   - What's unclear: Exact path.
   - Recommendation: Use `GET /users/me` as the convention. Single-line change if different.

3. **OTP resend rate limiting**
   - What we know: The STATE.md notes "OTP rate limiting behavior is unconfirmed -- may need resend countdown in Phase 7."
   - What's unclear: Backend rate limit (e.g., 5 per hour, 1 per 30 seconds).
   - Recommendation: Implement a 60-second client-side cooldown timer on the resend button. This is a safe default regardless of backend behavior. If the backend returns 429, display the error message.

4. **Phone number format validation**
   - What we know: Backend likely expects E.164 format (`+1XXXXXXXXXX`).
   - What's unclear: Whether the backend normalizes non-E.164 input or requires strict formatting.
   - Recommendation: Accept any reasonable phone input from the user. Do not enforce E.164 on the client. Let the backend normalize or reject. Show backend validation errors if the phone format is invalid (422 response).

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/lib/auth.ts`, `src/lib/api-client.ts`, `src/types/api.ts`, `src/lib/transformers.ts`, `src/lib/query-keys.ts`, `src/pages/LoginPage.tsx`, `src/components/ui/input-otp.tsx`, `src/App.tsx`, `package.json` -- direct file inspection
- [GitHub - guilhermerodz/input-otp](https://github.com/guilhermerodz/input-otp) -- OTP input API: `maxLength`, `onComplete`, `onChange`, `value`, `REGEXP_ONLY_DIGITS`, `autocomplete="one-time-code"` (v1.4.2 verified)
- [React Router v7 Private Routes](https://www.robinwieruch.de/react-router-private-routes/) -- `ProtectedRoute` pattern with `Navigate`, `Outlet`, layout routes
- [TanStack Query v5 QueryClient](https://tanstack.com/query/latest/docs/reference/QueryClient) -- `queryClient.clear()` for logout cache clearing
- [SMS OTP form best practices -- web.dev](https://web.dev/articles/sms-otp-form) -- `autocomplete="one-time-code"`, `inputmode="numeric"`, `type="text"`, form structure

### Secondary (MEDIUM confidence)
- [JWT Authentication in React: Secure Routes, Context, and Token Handling](https://www.syncfusion.com/blogs/post/implement-jwt-authentication-in-react) -- AuthContext + JWT pattern
- [Predictable React authentication with the Context API](https://blog.finiam.com/blog/predictable-react-authentication-with-the-context-api) -- Context-based auth with bootstrap
- [Building Reliable Protected Routes with React Router v7](https://dev.to/ra1nbow1/building-reliable-protected-routes-with-react-router-v7-1ka0) -- Protected route patterns
- [Session persistence patterns](https://ericjinks.com/blog/2025/session-persistence-patterns/) -- Refresh token bootstrap on page load
- Phase 6 Research and Summaries: `.planning/phases/06-api-foundation/06-RESEARCH.md`, `06-01-SUMMARY.md`, `06-02-SUMMARY.md` -- Foundation patterns and decisions

### Tertiary (LOW confidence)
- OTP API endpoint paths (`/auth/otp/send`, `/auth/otp/verify`) -- assumed based on common REST patterns; needs verification against live API
- Backend rate limiting behavior for OTP -- unconfirmed; 60-second client cooldown is a safe default

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed (react-router-dom 7.13.0, input-otp 1.4.2, @tanstack/react-query 5.83.0, axios 1.13.5); no new dependencies
- Architecture: HIGH -- AuthContext + ProtectedRoute + OTP login is a well-documented, widely-used pattern; verified against multiple sources and aligned with Phase 6 foundation
- Pitfalls: HIGH -- session bootstrap flash, redirect loops, and logout race conditions are well-known issues with documented solutions; verified against community resources and codebase inspection
- API integration: MEDIUM -- OTP endpoint paths are assumed but unconfirmed; the `ApiAuthResponse` type already exists and transformer functions are ready

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable domain -- all libraries are mature with predictable release cadences)
