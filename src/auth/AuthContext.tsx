import React, { createContext, useContext, useMemo, useState } from 'react';
import { config } from '../config';
import type { CredentialEntry, Role } from '../types';

export interface AuthUser {
  username: string;
  role: Role;
  displayName: string;
  loggedInAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  credentialsList: CredentialEntry[];
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  addManagedUser: (entry: CredentialEntry) => { ok: boolean; error?: string };
  removeManagedUser: (username: string) => void;
}

const SESSION_KEY = 'pged_auth_user';
const USERS_KEY = 'pged_managed_users';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed?.username && (parsed.role === 'ADMIN' || parsed.role === 'SUPER_ADMIN')) {
      return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

function loadManagedUsers(): CredentialEntry[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CredentialEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return [...config.AUTH_CREDENTIALS];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);
  const [credentialsList, setCredentialsList] = useState<CredentialEntry[]>(loadManagedUsers);

  const login = (username: string, password: string) => {
    const normalized = username.trim().toLowerCase();
    const match = credentialsList.find(
      (c) => c.username.toLowerCase() === normalized && c.password === password
    );

    if (!match) {
      return { ok: false, error: 'Invalid username or password.' };
    }

    const sessionUser: AuthUser = {
      username: match.username,
      role: match.role,
      displayName: match.displayName,
      loggedInAt: new Date().toISOString(),
    };
    setUser(sessionUser);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    } catch {
      // Ignore storage error
    }
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const addManagedUser = (entry: CredentialEntry) => {
    const trimmed = entry.username.trim();
    if (!trimmed || !entry.password.trim()) {
      return { ok: false, error: 'Username and password are required.' };
    }
    if (credentialsList.some((c) => c.username.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: 'A user with that username already exists.' };
    }
    const next = [...credentialsList, { ...entry, username: trimmed }];
    setCredentialsList(next);
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    return { ok: true };
  };

  const removeManagedUser = (username: string) => {
    if (user?.username.toLowerCase() === username.toLowerCase()) return;
    const next = credentialsList.filter((c) => c.username.toLowerCase() !== username.toLowerCase());
    setCredentialsList(next);
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const value = useMemo(
    () => ({
      user,
      credentialsList,
      login,
      logout,
      addManagedUser,
      removeManagedUser,
    }),
    [user, credentialsList]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
