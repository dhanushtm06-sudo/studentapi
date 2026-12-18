import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authStore';
import { clearAccessToken, subscribeAuthEvents } from '../services/apiClient';
import {
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
} from '../services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeAuthEvents((event) => {
      if (!active) return;
      if (event.type === 'LOGOUT') {
        setUser(null);
      } else if (event.type === 'SESSION_REFRESHED' && event.user) {
        setUser(event.user);
      }
    });

    (async () => {
      try {
        const data = await refreshSession();
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          clearAccessToken();
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    authLoading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
