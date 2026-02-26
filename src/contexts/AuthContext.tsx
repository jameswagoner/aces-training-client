import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  setTokens,
  clearTokens,
  getRefreshToken,
  refreshAccessToken,
  logoutFromServer,
  setAuthFailureCallback,
  clearAuthFailureCallback,
} from '@/lib/auth';
import { transformUserProfile, transformAuthUser } from '@/lib/transformers';
import type { UserProfile } from '@/types/training';
import type { ApiAuthUser, ApiUserProfile } from '@/types/api';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, refreshToken: string, apiUser: ApiAuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const logout = useCallback(() => {
    logoutFromServer(); // fire-and-forget server notification
    clearTokens(); // tokens first to prevent race condition
    queryClient.clear(); // remove all cached data
    setUser(null); // clear user state
  }, [queryClient]);

  const login = useCallback(
    (accessToken: string, refreshToken: string, apiUser: ApiAuthUser) => {
      setTokens(accessToken, refreshToken);
      setUser(transformAuthUser(apiUser));
    },
    []
  );

  // Session bootstrap: restore auth state on page refresh
  useEffect(() => {
    const bootstrap = async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        await refreshAccessToken();
        const { data: responseData } = await apiClient.get<{ data: ApiUserProfile }>('/users/me');
        setUser(transformUserProfile(responseData.data));
      } catch {
        clearTokens();
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  // Register auth failure callback so Axios interceptor triggers React-aware logout
  useEffect(() => {
    setAuthFailureCallback(() => logout());
    return () => clearAuthFailureCallback();
  }, [logout]);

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
