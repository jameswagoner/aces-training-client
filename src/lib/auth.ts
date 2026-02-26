import axios from 'axios';

// Access token stored in memory only (never persisted to storage)
let _accessToken: string | null = null;

// localStorage key for refresh token
const REFRESH_KEY = 'aces_refresh_token';

/**
 * Get the current access token from memory.
 */
export function getAccessToken(): string | null {
  return _accessToken;
}

/**
 * Store both tokens: access token in memory, refresh token in localStorage.
 */
export function setTokens(access: string, refresh: string): void {
  _accessToken = access;
  localStorage.setItem(REFRESH_KEY, refresh);
}

/**
 * Get the refresh token from localStorage.
 */
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

/**
 * Clear all tokens (logout). Removes access token from memory and refresh token from localStorage.
 */
export function clearTokens(): void {
  _accessToken = null;
  localStorage.removeItem(REFRESH_KEY);
}

/**
 * Refresh the access token using the stored refresh token.
 *
 * CRITICAL: Uses bare axios.post() (NOT apiClient) to avoid triggering
 * the 401 response interceptor loop. ACETrakx rotates refresh tokens
 * on each use, so the new refresh token from the response must be stored.
 */
export async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
    {},
    { headers: { Authorization: `Bearer ${refreshToken}` } }
  );

  const { accessToken, refreshToken: newRefreshToken } = response.data;
  setTokens(accessToken, newRefreshToken);

  return accessToken;
}

/**
 * Fire-and-forget logout call to the server.
 * Sends POST /auth/logout with the current access token so the server
 * can invalidate the session. Errors are silently swallowed -- the
 * client-side token clearing handles the actual logout.
 */
export function logoutFromServer(): void {
  const token = getAccessToken();
  if (!token) return;

  axios
    .post(
      `${import.meta.env.VITE_API_BASE_URL}/auth/logout`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    )
    .catch(() => {});
}

// --- Auth Failure Callback ---
// Module-scoped callback that AuthContext sets on mount.
// The Axios interceptor calls onAuthFailure() instead of window.location.href
// to trigger a React-aware logout without full page reload.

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
    // Fallback during bootstrap before AuthContext registers its callback
    window.location.href = '/';
  }
}
