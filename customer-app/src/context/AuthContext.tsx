/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/store";
import { setUnauthorizedHandler } from "../lib/api";
import { clearSession, loadSession, saveSession } from "../lib/storage";
import type { AuthResponse } from "../types";

interface AuthContextValue {
  user: AuthResponse | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken?: string, accessToken?: string) => Promise<void>;
  register: (name: string, email: string, phone: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthResponse | null>(() => loadSession());
  const [ready] = useState(true);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(undefined);
  }, [logout]);

  const persist = useCallback((response: AuthResponse) => {
    saveSession(response);
    setUser(response);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      login: async (email, password) => persist(await authApi.login(email, password)),
      loginWithGoogle: async (idToken?: string, accessToken?: string) =>
        persist(await authApi.loginWithGoogle(idToken, accessToken)),
      register: async (name, email, phone, password) =>
        persist(await authApi.register(name, email, phone, password)),
      logout,
    }),
    [logout, persist, ready, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
