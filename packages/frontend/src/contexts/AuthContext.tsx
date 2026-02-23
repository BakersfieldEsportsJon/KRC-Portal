import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import api from '../lib/api';
import type { User, LoginCredentials, MfaVerifyPayload } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<{ mfaRequired: boolean }>;
  verifyMfa: (payload: MfaVerifyPayload) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  checkSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (credentials: LoginCredentials): Promise<{ mfaRequired: boolean }> => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.mfaRequired) {
      return { mfaRequired: true };
    }
    setUser(data.user);
    return { mfaRequired: false };
  };

  const verifyMfa = async (payload: MfaVerifyPayload): Promise<void> => {
    await api.post('/auth/mfa/verify', payload);
    const { data } = await api.get('/auth/me');
    setUser(data.user);
  };

  const logout = async (): Promise<void> => {
    await api.post('/auth/logout');
    setUser(null);
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyMfa, logout, isAdmin, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
