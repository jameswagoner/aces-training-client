import axios, { type InternalAxiosRequestConfig, type AxiosError } from 'axios';
import { getAccessToken, refreshAccessToken, clearTokens, onAuthFailure } from './auth';

/**
 * Axios instance configured for the ACETrakx API.
 * - Request interceptor: attaches JWT Bearer token
 * - Response interceptor: handles 401 with transparent token refresh and concurrent request queue
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30_000,
});

// --- Request Interceptor: Attach JWT ---

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Response Interceptor: 401 Refresh with Concurrent Request Queue ---

// Prevents duplicate refresh calls when multiple concurrent requests receive 401.
// ACETrakx rotates refresh tokens on use, so only one refresh can happen at a time.
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

/**
 * Process all queued requests after a refresh attempt completes.
 */
function processQueue(error: unknown, token: string | null): void {
  failedQueue.forEach((pending) => {
    if (error) {
      pending.reject(error);
    } else {
      pending.resolve(token!);
    }
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  // Success handler: pass response through
  (response) => response,

  // Error handler: intercept 401 for token refresh
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Only handle 401 errors that haven't already been retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      // If a refresh is already in progress, queue this request
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      // First 401 triggers the refresh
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
        onAuthFailure();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Non-401 errors: reject as-is
    return Promise.reject(error);
  }
);
