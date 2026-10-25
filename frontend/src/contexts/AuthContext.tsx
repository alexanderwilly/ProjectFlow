"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { api, isServerUnavailable } from '@/app/api/axios';

export interface User {
  id: string;
  email: string;
  full_name: string;
  skill_level?: string | null;
  is_admin?: boolean;
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  /** The session couldn't be checked because the API didn't answer (not a sign-out). */
  serverUnavailable: boolean;
  /** Checks the session again, e.g. after the backend comes back. */
  retrySession: () => Promise<void>;
  login: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface SessionResult {
  user: User | null;
  serverUnavailable: boolean;
}

async function fetchSession(): Promise<SessionResult> {
  try {
    const res = await api.get('/auth/me');
    return { user: res.data?.data ?? null, serverUnavailable: false };
  } catch (err) {
    // An unreachable backend says nothing about the session: report the
    // outage instead of treating the user as signed out.
    return { user: null, serverUnavailable: isServerUnavailable(err) };
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [serverUnavailable, setServerUnavailable] = useState<boolean>(false);

  const applySession = useCallback((result: SessionResult) => {
    setUser(result.user);
    setServerUnavailable(result.serverUnavailable);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchSession().then((result) => {
      if (active) applySession(result);
    });
    return () => {
      active = false;
    };
  }, [applySession]);

  const retrySession = useCallback(async () => {
    setIsLoading(true);
    applySession(await fetchSession());
  }, [applySession]);

  const login = (userData: User) => {
    setServerUnavailable(false);
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, serverUnavailable, retrySession, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
