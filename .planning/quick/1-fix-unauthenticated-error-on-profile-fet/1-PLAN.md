---
phase: quick-fix
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/pages/LoginPage.tsx
  - src/lib/auth.ts
  - src/contexts/AuthContext.tsx
  - src/hooks/use-profile.ts
autonomous: false
requirements: [FIX-AUTH-01]

must_haves:
  truths:
    - "After OTP verification, the access token is stored in memory and sent as Bearer header on all subsequent API requests"
    - "After OTP verification and redirect to dashboard, GET /users/me returns the user profile (not 401 Unauthenticated)"
    - "Page refresh with valid refresh token in localStorage restores auth state and fetches profile successfully"
  artifacts:
    - path: "src/pages/LoginPage.tsx"
      provides: "OTP verify response unwrapping that handles the data-envelope format"
    - path: "src/lib/auth.ts"
      provides: "Refresh token response unwrapping that handles the data-envelope format"
    - path: "src/contexts/AuthContext.tsx"
      provides: "Bootstrap /users/me response unwrapping that handles the data-envelope format"
    - path: "src/hooks/use-profile.ts"
      provides: "Profile query response unwrapping that handles the data-envelope format"
  key_links:
    - from: "src/pages/LoginPage.tsx"
      to: "src/lib/auth.ts"
      via: "login() -> setTokens(access_token, refresh_token)"
      pattern: "login\\(.*access_token.*refresh_token"
    - from: "src/lib/api-client.ts"
      to: "src/lib/auth.ts"
      via: "request interceptor reads getAccessToken()"
      pattern: "getAccessToken\\(\\)"
    - from: "src/hooks/use-profile.ts"
      to: "src/lib/api-client.ts"
      via: "apiClient.get('/users/me') sends Bearer token"
      pattern: "apiClient\\.get.*users/me"
---

<objective>
Fix the 401 "Unauthenticated" error that occurs when fetching the user profile after successful OTP verification.

Purpose: The ACETrakx Laravel backend wraps API responses in a `{ data: {...} }` envelope. The current code destructures `response.data` expecting the auth/profile payload at the top level (e.g., `data.access_token`), but the actual payload is nested inside `response.data.data`. This means `setTokens(undefined, undefined)` is called, no Bearer header is sent on subsequent requests, and the API returns 401.

Output: Auth token is properly extracted from the API response envelope and stored in memory, enabling authenticated requests to succeed.
</objective>

<execution_context>
@/Users/jameswagoner/.claude/get-shit-done/workflows/execute-plan.md
@/Users/jameswagoner/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/pages/LoginPage.tsx
@src/lib/auth.ts
@src/lib/api-client.ts
@src/contexts/AuthContext.tsx
@src/hooks/use-profile.ts
@src/types/api.ts

<interfaces>
From src/lib/auth.ts:
```typescript
export function getAccessToken(): string | null;
export function setTokens(access: string, refresh: string): void;
export function getRefreshToken(): string | null;
export function clearTokens(): void;
export function refreshAccessToken(): Promise<string>;
```

From src/types/api.ts:
```typescript
export interface ApiAuthResponse {
  access_token: string;
  refresh_token: string;
  user: ApiUserProfile;
}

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
```

From src/lib/api-client.ts:
```typescript
// Request interceptor attaches Bearer token from getAccessToken()
// Response interceptor handles 401 with refresh token rotation
export const apiClient: AxiosInstance;
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add response envelope unwrapping to auth and profile API calls</name>
  <files>
    src/pages/LoginPage.tsx
    src/lib/auth.ts
    src/contexts/AuthContext.tsx
    src/hooks/use-profile.ts
  </files>
  <action>
The ACETrakx Laravel API wraps responses in a `{ data: {...} }` envelope. Four locations need to unwrap this envelope:

1. **src/pages/LoginPage.tsx** (handleVerifyOtp, ~line 76):
   Current: `const { data } = await apiClient.post<ApiAuthResponse>('/auth/otp/verify', ...);`
   Then: `login(data.access_token, data.refresh_token, data.user);`

   Change the type parameter and destructuring to handle the `{ data: ApiAuthResponse }` envelope:
   ```typescript
   const { data: responseData } = await apiClient.post<{ data: ApiAuthResponse }>(
     '/auth/otp/verify',
     { phone: phone.trim(), otp: code }
   );
   const authData = responseData.data;
   login(authData.access_token, authData.refresh_token, authData.user);
   ```

2. **src/lib/auth.ts** (refreshAccessToken, ~line 53):
   Current: `const { access_token, refresh_token } = response.data;`

   Change to unwrap the envelope:
   ```typescript
   const { access_token, refresh_token } = response.data.data;
   ```
   Also update the type annotation on the axios.post call to reflect the envelope:
   ```typescript
   const response = await axios.post<{ data: { access_token: string; refresh_token: string } }>(
     `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
     { refresh_token: refreshToken }
   );
   ```

3. **src/contexts/AuthContext.tsx** (bootstrap useEffect, ~line 63):
   Current: `const { data } = await apiClient.get<ApiUserProfile>('/users/me');`
   Then: `setUser(transformUserProfile(data));`

   Change to unwrap the envelope:
   ```typescript
   const { data: responseData } = await apiClient.get<{ data: ApiUserProfile }>('/users/me');
   setUser(transformUserProfile(responseData.data));
   ```

4. **src/hooks/use-profile.ts** (queryFn, ~line 15):
   Current: `const response = await apiClient.get<ApiUserProfile>('/users/me');`
   Then: `return transformUserProfile(response.data);`

   Change to unwrap the envelope:
   ```typescript
   const response = await apiClient.get<{ data: ApiUserProfile }>('/users/me');
   return transformUserProfile(response.data.data);
   ```

IMPORTANT: Do NOT change any other hooks (use-modules, use-certificates, use-safety, etc.) -- they already correctly handle the data envelope with `response.data.data` patterns. Only the four files listed above have the bug.

Add a console.log in LoginPage's handleVerifyOtp (inside the try block, before calling login) that logs the response structure for debugging:
```typescript
console.log('[Auth] OTP verify response:', JSON.stringify(responseData, null, 2));
```
This log should be removed after verification but helps confirm the fix works.
  </action>
  <verify>
    Run `npm run build` from the project root -- build succeeds with no TypeScript errors in the modified files. Then grep to confirm the envelope unwrapping pattern:
    ```
    grep -n "\.data\.data\|responseData\.data" src/pages/LoginPage.tsx src/lib/auth.ts src/contexts/AuthContext.tsx src/hooks/use-profile.ts
    ```
    All four files should show the unwrapping pattern. Also verify no bare `data.access_token` patterns remain in the auth flow:
    ```
    grep -n "data\.access_token\|data\.refresh_token" src/pages/LoginPage.tsx src/lib/auth.ts
    ```
    These should only appear within the correctly unwrapped context (after envelope extraction).
  </verify>
  <done>
    - LoginPage extracts auth tokens from response.data.data envelope after OTP verify
    - auth.ts refreshAccessToken extracts tokens from response.data.data envelope
    - AuthContext bootstrap extracts user profile from response.data.data envelope
    - useProfile hook extracts user profile from response.data.data envelope
    - Build passes with zero TypeScript errors
    - After OTP verification, Bearer token is properly set on subsequent API requests
  </done>
</task>

<task type="checkpoint:human-verify" gate="blocking">
  <name>Task 2: Verify auth flow works end-to-end</name>
  <files>src/pages/LoginPage.tsx</files>
  <action>
Human verification of the complete auth flow after the envelope unwrapping fix. The user must test OTP login through to dashboard profile loading in the browser.
  </action>
  <verify>
    Human confirms:
    1. OTP verification succeeds and redirects to dashboard
    2. GET /users/me returns 200 (not 401)
    3. Dashboard shows user name and profile data
    4. Page refresh preserves auth state
  </verify>
  <done>
    User confirms profile loads successfully after OTP verification with no 401 errors.
  </done>
</task>

</tasks>

<verification>
- `npm run build` completes with zero errors
- No TypeScript errors in modified files
- grep confirms data envelope unwrapping in all four auth-related files
- No remaining bare `data.access_token` patterns that skip the envelope
</verification>

<success_criteria>
- OTP verification stores valid access token in memory
- Dashboard loads user profile without 401 error
- Page refresh restores auth state via refresh token
- All existing build checks pass
</success_criteria>

<output>
After completion, create `.planning/quick/1-fix-unauthenticated-error-on-profile-fet/1-SUMMARY.md`
</output>
